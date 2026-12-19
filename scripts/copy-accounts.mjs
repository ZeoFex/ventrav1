#!/usr/bin/env node
/**
 * Copy ONLY account data from an old VentraPOS database to a new one.
 *
 * Copies, in this order (parents before children):
 *   businesses, branches, users, permissions, roles, role_permissions, user_roles,
 *   shoppers (customer accounts), superadmins (platform admins)
 * Does NOT copy products, sales, customers, stock, orders, payments, logs or anything else.
 *
 * Safe to run more than once: rows that already exist in the new database (same primary
 * key or unique value) are skipped, never overwritten.
 *
 * Before running: create the tables in the NEW database with
 *   DIRECT_URL="<new database, port 5432>" pnpm db:push
 * Do not seed permissions or create accounts in the new database before this copy:
 * roles and staff roles point at the old permission and user ids.
 *
 * Usage (dry run first, it only counts):
 *   OLD_DATABASE_URL="postgresql://..." NEW_DATABASE_URL="postgresql://..." node scripts/copy-accounts.mjs
 *   OLD_DATABASE_URL="..." NEW_DATABASE_URL="..." node scripts/copy-accounts.mjs --apply
 *
 * Use port 5432 (session pooler or direct connection) for both URLs, not the 6543 transaction pooler.
 * If a password contains @ : / ? # or %, write it URL-encoded (@ becomes %40).
 */
import postgres from "postgres";

const TABLES = [
    "businesses",
    "branches",
    "users",
    "permissions",
    "roles",
    "role_permissions",
    "user_roles",
    "shoppers",
    "superadmins",
];
const BATCH = 500;

const apply = process.argv.includes("--apply");
const oldUrl = process.env.OLD_DATABASE_URL;
const newUrl = process.env.NEW_DATABASE_URL;

if (!oldUrl || !newUrl) {
    console.error("Set OLD_DATABASE_URL and NEW_DATABASE_URL.");
    process.exit(1);
}
if (oldUrl === newUrl) {
    console.error("OLD_DATABASE_URL and NEW_DATABASE_URL are the same database. Stopping.");
    process.exit(1);
}
for (const [name, url] of [["OLD_DATABASE_URL", oldUrl], ["NEW_DATABASE_URL", newUrl]]) {
    try {
        new URL(url);
    } catch {
        console.error(`${name} is not a valid URL. If the password has @ or other symbols, encode them (@ = %40).`);
        process.exit(1);
    }
}

const oldDb = postgres(oldUrl, { max: 1, connect_timeout: 15, prepare: false });
const newDb = postgres(newUrl, { max: 1, connect_timeout: 15, prepare: false });

async function columns(db, table) {
    const rows = await db`
        select column_name from information_schema.columns
        where table_schema = 'public' and table_name = ${table}
        order by ordinal_position`;
    return rows.map((r) => r.column_name);
}

async function main() {
    const host = (u) => new URL(u).host;
    console.log(`From: ${host(oldUrl)}\nTo:   ${host(newUrl)}\nMode: ${apply ? "APPLY (writing)" : "dry run (nothing is written)"}\n`);

    const plan = [];
    for (const table of TABLES) {
        const oldCols = await columns(oldDb, table);
        if (oldCols.length === 0) {
            console.log(`- ${table}: not in the old database, skipped`);
            continue;
        }
        const newCols = await columns(newDb, table);
        if (newCols.length === 0) {
            throw new Error(`Table "${table}" is missing in the NEW database. Run pnpm db:push against it first.`);
        }
        const shared = oldCols.filter((c) => newCols.includes(c));
        const dropped = oldCols.filter((c) => !newCols.includes(c));
        const [{ n: oldCount }] = await oldDb`select count(*)::int as n from ${oldDb(table)}`;
        const [{ n: newCount }] = await newDb`select count(*)::int as n from ${newDb(table)}`;
        plan.push({ table, shared, oldCount });
        console.log(
            `- ${table}: ${oldCount} in old, ${newCount} already in new` +
                (dropped.length ? ` (old-only columns not copied: ${dropped.join(", ")})` : ""),
        );
    }

    if (!apply) {
        console.log("\nDry run finished. Add --apply to copy.");
        return;
    }

    await newDb.begin(async (tx) => {
        for (const { table, shared, oldCount } of plan) {
            let copied = 0;
            for (let offset = 0; offset < oldCount; offset += BATCH) {
                const rows = await oldDb`
                    select row_to_json(t) as r from (
                        select ${oldDb(shared)} from ${oldDb(table)} order by 1 limit ${BATCH} offset ${offset}
                    ) t`;
                if (rows.length === 0) break;
                const json = JSON.stringify(rows.map((x) => x.r));
                const result = await tx`
                    insert into ${tx(table)} (${tx(shared)})
                    select ${tx(shared)} from json_populate_recordset(null::${tx(table)}, ${json}::text::json)
                    on conflict do nothing`;
                copied += result.count;
            }
            console.log(`  copied ${copied} new rows into ${table}`);
        }
    });
    console.log("\nDone. Every table was copied in one transaction, so a failure leaves the new database unchanged.");
}

main()
    .catch((err) => {
        console.error("\nStopped:", err.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        await oldDb.end({ timeout: 5 });
        await newDb.end({ timeout: 5 });
    });
