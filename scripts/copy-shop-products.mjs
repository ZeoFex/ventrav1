#!/usr/bin/env node
/**
 * Copy ONE shop's product catalogue from an old VentraPOS database to a new one.
 * The shop is found by the email of one of its users (owner or staff).
 *
 * Copies: categories, subcategories, tags, products, product_tags, product_variations,
 * product_barcode_labels. Stock counts come across; reserved stock is set to 0 because
 * the orders that reserved it are not copied.
 *
 * The shop (business, branches, users) must already exist in the new database,
 * for example copied with scripts/copy-accounts.mjs.
 *
 * Usage (dry run first):
 *   OLD_DATABASE_URL=... NEW_DATABASE_URL=... node scripts/copy-shop-products.mjs --email owner@example.com
 *   ... --apply
 * Use port 5432 for both URLs. Encode @ in passwords as %40.
 * Safe to re-run: existing rows are skipped, never overwritten. One transaction.
 */
import postgres from "postgres";

const args = process.argv.slice(2);
const apply = args.includes("--apply");
const emailArg = args[args.indexOf("--email") + 1];
const oldUrl = process.env.OLD_DATABASE_URL;
const newUrl = process.env.NEW_DATABASE_URL;

if (!oldUrl || !newUrl || !emailArg || args.indexOf("--email") === -1) {
    console.error("Usage: OLD_DATABASE_URL=... NEW_DATABASE_URL=... node scripts/copy-shop-products.mjs --email someone@example.com [--apply]");
    process.exit(1);
}
if (oldUrl === newUrl) {
    console.error("OLD and NEW are the same database. Stopping.");
    process.exit(1);
}

const email = emailArg.trim().toLowerCase();
const oldDb = postgres(oldUrl, { max: 1, connect_timeout: 15, prepare: false });
const newDb = postgres(newUrl, { max: 1, connect_timeout: 15, prepare: false });

// Rows of each table that belong to the shop. `b` is the business id.
const TABLES = [
    { table: "categories", where: (db, b) => db`business_id = ${b}` },
    { table: "subcategories", where: (db, b) => db`business_id = ${b}` },
    { table: "tags", where: (db, b) => db`business_id = ${b}` },
    { table: "products", where: (db, b) => db`business_id = ${b}`, zero: ["stock_reserved"] },
    {
        table: "product_tags",
        where: (db, b) => db`product_id in (select id from products where business_id = ${b})`,
    },
    {
        table: "product_variations",
        where: (db, b) => db`product_id in (select id from products where business_id = ${b})`,
        zero: ["stock_reserved"],
    },
    { table: "product_barcode_labels", where: (db, b) => db`business_id = ${b}` },
];

async function columns(db, table) {
    const rows = await db`
        select column_name from information_schema.columns
        where table_schema = 'public' and table_name = ${table}
        order by ordinal_position`;
    return rows.map((r) => r.column_name);
}

async function findBusiness(db) {
    const rows = await db`
        select u.business_id as id, b.name
        from users u join businesses b on b.id = u.business_id
        where u.email_normalized = ${email} or lower(u.email) = ${email}
        limit 2`;
    return rows;
}

async function main() {
    const [oldShop] = await findBusiness(oldDb);
    if (!oldShop) throw new Error(`No user with email ${email} in the old database.`);
    const [newShop] = await findBusiness(newDb);
    if (!newShop) throw new Error(`That shop's account is not in the new database yet. Copy accounts first.`);
    if (newShop.id !== oldShop.id) throw new Error("The shop has a different id in the new database. Stopping.");
    console.log(`Shop: ${oldShop.name}\nMode: ${apply ? "APPLY (writing)" : "dry run (nothing is written)"}\n`);

    const plan = [];
    for (const spec of TABLES) {
        const oldCols = await columns(oldDb, spec.table);
        const newCols = await columns(newDb, spec.table);
        if (!oldCols.length || !newCols.length) {
            console.log(`- ${spec.table}: missing in ${oldCols.length ? "new" : "old"} database, skipped`);
            continue;
        }
        const shared = oldCols.filter((c) => newCols.includes(c));
        const [{ n }] = await oldDb`select count(*)::int as n from ${oldDb(spec.table)} where ${spec.where(oldDb, oldShop.id)}`;
        plan.push({ ...spec, shared, count: n });
        console.log(`- ${spec.table}: ${n} rows for this shop`);
    }

    if (!apply) {
        console.log("\nDry run finished. Add --apply to copy.");
        return;
    }

    await newDb.begin(async (tx) => {
        for (const spec of plan) {
            if (spec.count === 0) continue;
            const rows = await oldDb`
                select row_to_json(t) as r from (
                    select ${oldDb(spec.shared)} from ${oldDb(spec.table)} where ${spec.where(oldDb, oldShop.id)}
                ) t`;
            const data = rows.map(({ r }) => {
                for (const col of spec.zero ?? []) if (col in r) r[col] = 0;
                return r;
            });
            let copied = 0;
            for (let i = 0; i < data.length; i += 500) {
                const json = JSON.stringify(data.slice(i, i + 500));
                const result = await tx`
                    insert into ${tx(spec.table)} (${tx(spec.shared)})
                    select ${tx(spec.shared)} from json_populate_recordset(null::${tx(spec.table)}, ${json}::text::json)
                    on conflict do nothing`;
                copied += result.count;
            }
            console.log(`  copied ${copied} new rows into ${spec.table}`);
        }
    });
    console.log("\nDone (one transaction).");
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
