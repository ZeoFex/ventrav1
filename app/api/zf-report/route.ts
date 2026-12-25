import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { COOKIE_NAMES } from "@/server/config/auth-config";
import { verifyAccessToken } from "@/server/auth/token-service";
import { db } from "@/server/db";
import { businesses } from "@/server/db/schema/businesses";
import { users } from "@/server/db/schema/users";
import { sendMessageReceivedEmail } from "@/server/auth/email-service";
import { rateLimitKey } from "@/server/lib/rate-limit";
import { reportIncident } from "@/server/monitoring/zeofex-monitor";

const TOPICS: Record<string, { label: string; payment: boolean }> = {
    broken: { label: "Something isn't working", payment: false },
    payments: { label: "Payments and billing", payment: true },
    printing: { label: "Printing and receipts", payment: false },
    other: { label: "Something else", payment: false },
};
const SHOT_TYPES = ["image/png", "image/jpeg", "image/webp"];
/** "owner" -> "Owner", "branch_manager" -> "Branch manager". */
const roleLabel = (role: string) => {
    const words = role.replace(/[_-]+/g, " ").trim();
    return words ? words[0]!.toUpperCase() + words.slice(1) : role;
};
const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : undefined);

/**
 * Browser errors and "Report a problem" from shops, passed on to the ZeoFex Workspace with the shop attached.
 * The browser never sees the Workspace secret; this route signs on the server. Rate limited per IP.
 */
export async function POST(req: NextRequest) {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const limit = await rateLimitKey(`zf-report:${ip}`, 20, 600);
    if (!limit.ok) return NextResponse.json({ error: "Too many reports. Try again in a few minutes." }, { status: 429 });
    const raw = await req.text();
    if (raw.length > 1_500_000) return NextResponse.json({ error: "Too large" }, { status: 413 });
    let b: Record<string, unknown>;
    try {
        b = JSON.parse(raw);
    } catch {
        return NextResponse.json({ error: "Bad request" }, { status: 400 });
    }

    // Which shop, if someone is signed in. Never trust a shop id sent by the browser.
    let customerRef: string | undefined;
    let customerName: string | undefined;
    let userId: string | undefined;
    let reporterName: string | undefined;
    let reporterRole: string | undefined;
    try {
        const token = (await cookies()).get(COOKIE_NAMES.ACCESS)?.value;
        if (token) {
            const p = await verifyAccessToken(token);
            if (typeof p.sub === "string") userId = p.sub;
            if (typeof p.name === "string") reporterName = p.name;
            if (typeof p.role === "string") reporterRole = roleLabel(p.role);
            if (p.bid) {
                customerRef = p.bid;
                const [row] = await db.select({ name: businesses.name }).from(businesses).where(eq(businesses.id, p.bid)).limit(1);
                customerName = row?.name;
            }
        }
    } catch {
        /* not signed in */
    }

    const kind = b.kind === "REPORT" ? "REPORT" : "BROWSER";
    if (kind === "REPORT") {
        const topic = TOPICS[String(b.topic)] ?? TOPICS.other!;
        const note = str(b.note, 2000)?.trim();
        if (!note || note.length < 10) return NextResponse.json({ error: "Tell us what you were doing and what went wrong." }, { status: 422 });
        let screenshot: { mime: string; base64: string } | undefined;
        const s = b.screenshot as { mime?: unknown; base64?: unknown } | undefined;
        if (s && typeof s.mime === "string" && SHOT_TYPES.includes(s.mime) && typeof s.base64 === "string" && s.base64.length < 1_400_000) screenshot = { mime: s.mime, base64: s.base64 };
        await reportIncident({
            kind: "REPORT",
            title: `${topic.label}: ${note.split("\n")[0]!.slice(0, 120)}`,
            message: `Topic picked: ${topic.label}`,
            url: str(b.url, 500),
            category: topic.payment ? "PAYMENT" : "GENERAL",
            customerRef,
            customerName,
            reporterName,
            reporterRole,
            userNote: note,
            data: { topic: String(b.topic ?? "other"), signedIn: !!userId, userId, userAgent: req.headers.get("user-agent")?.slice(0, 200) },
            screenshot,
        });
        // "We got your problem report" to the person who sent it (signed-in users only, once per 10 minutes).
        if (userId) {
            try {
                const [u] = await db
                    .select({ email: users.email, firstName: users.firstName })
                    .from(users)
                    .where(eq(users.id, userId))
                    .limit(1);
                const ack = u?.email ? await rateLimitKey(`zf-report:ack:${userId}`, 1, 600) : { ok: false as const };
                if (u?.email && ack.ok) {
                    await sendMessageReceivedEmail({ to: u.email, firstName: u.firstName, topic: topic.label, message: note, source: "report" });
                }
            } catch {
                /* the report itself was sent; a missing confirmation email is not an error for the shop */
            }
        }
        return NextResponse.json({ ok: true });
    }

    const title = str(b.title, 200);
    if (!title) return NextResponse.json({ ok: true });
    await reportIncident({
        kind: "BROWSER",
        title,
        message: str(b.message, 2000),
        stack: str(b.stack, 8000),
        url: str(b.url, 500),
        customerRef,
        customerName,
        data: { userAgent: req.headers.get("user-agent")?.slice(0, 200) },
    });
    return NextResponse.json({ ok: true });
}
