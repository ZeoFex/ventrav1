import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import { PublicShell } from "@/app/components/landing/public-shell";

type Solution = {
    name: string;
    headline: string;
    intro: string;
    points: { title: string; body: string }[];
    note?: string;
};

const SOLUTIONS: Record<string, Solution> = {
    supermarkets: {
        name: "Supermarkets and mini marts",
        headline: "Keep the queue moving and the shelves full",
        intro: "For shops with hundreds or thousands of items, several tills and a team working shifts.",
        points: [
            { title: "Fast checkout", body: "Scan with a USB scanner or the phone camera. Sell by the piece, the pack, the kilo or the litre." },
            { title: "Products added for you", body: "Pick common items from the VentraPOS catalogue instead of typing every name and barcode yourself." },
            { title: "Low-stock and expiry alerts", body: "See what is running out and what expires soon, before it costs you." },
            { title: "Supplier orders", body: "Order from suppliers, receive the goods and update stock in one step." },
            { title: "Staff and shifts", body: "Give each cashier their own login, open and close the register, and check the Z-report at the end of the day." },
            { title: "More than one branch", body: "Run up to two branches on the Shop plan, or more on Growth, with stock transfers between them." },
        ],
    },
    pharmacies: {
        name: "Pharmacies and chemical shops",
        headline: "Know what is in stock and when it expires",
        intro: "For pharmacies and licensed chemical sellers who need to watch batches, expiry dates and who sold what.",
        points: [
            { title: "Expiry dates", body: "Record an expiry date on each product or supplier delivery. The Expiring stock list shows what to sell first or send back." },
            { title: "Batches from suppliers", body: "Each delivery is kept with its supplier, date and quantity, so you can trace any item back." },
            { title: "Staff roles", body: "Decide who can give discounts, refund a sale or change prices. Changes to stock, prices and sales are kept in a log." },
            { title: "Customer records", body: "Keep regular customers' details and what they bought, and let trusted customers buy on account." },
            { title: "Works offline", body: "Keep selling for up to three days without internet. Sales sync when you reconnect." },
            { title: "Clear reports", body: "Daily sales, profit by product and stock value, ready for your accountant." },
        ],
    },
    boutiques: {
        name: "Boutiques and beauty shops",
        headline: "Sell in the shop and online from one stock list",
        intro: "For fashion, shoe, cosmetics and beauty shops that sell to walk-in customers and on social media.",
        points: [
            { title: "Your own online shop", body: "Turn on a shop page with your products and prices. Customers order online and you get the order in VentraPOS." },
            { title: "Chat with buyers", body: "Answer customer questions about an item from inside the dashboard." },
            { title: "Photos on every product", body: "Add pictures so staff and online customers can tell items apart." },
            { title: "Discounts", body: "Run a sale or give a regular customer a set discount, and see what it cost you." },
            { title: "Loyal customers", body: "Keep a record of who buys often and what they like." },
            { title: "Know your profit", body: "See what you made on each item after the cost price, not only what you sold." },
        ],
    },
    restaurants: {
        name: "Restaurants and cafés",
        headline: "A till for food businesses",
        intro: "VentraPOS already works for cafés, bakeries and take-aways that sell set items at a counter.",
        points: [
            { title: "Quick menu buttons", body: "Show your menu as picture tiles on the till so staff can tap instead of searching." },
            { title: "Stock for ingredients and drinks", body: "Track drinks, packaged items and ingredients you buy by the kilo or litre." },
            { title: "Expenses", body: "Record gas, transport and market runs so your profit is real." },
            { title: "Staff logins", body: "Each staff member signs in with their own account, so you know who sold what." },
        ],
        note: "A full restaurant version, with table orders, a kitchen screen and a QR menu, is being built. Contact us if you would like to try it early.",
    },
};

export function generateStaticParams() {
    return Object.keys(SOLUTIONS).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
    const { slug } = await params;
    const s = SOLUTIONS[slug];
    if (!s) return {};
    return { title: `VentraPOS for ${s.name.toLowerCase()}`, description: s.intro, alternates: { canonical: `/solutions/${slug}` } };
}

export default async function SolutionPage({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const s = SOLUTIONS[slug];
    if (!s) notFound();

    return (
        <PublicShell>
            <main className="flex-1 px-4 pb-20 pt-12 sm:px-6">
                <div className="mx-auto max-w-5xl">
                    <p className="text-sm font-bold uppercase tracking-wide text-[#006c49] dark:text-[#6ffbbe]">VentraPOS for {s.name.toLowerCase()}</p>
                    <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">{s.headline}</h1>
                    <p className="mt-4 max-w-2xl text-lg text-muted-foreground">{s.intro}</p>

                    <div className="mt-10 grid gap-4 sm:grid-cols-2">
                        {s.points.map((p) => (
                            <div key={p.title} className="flex gap-3 rounded-2xl border border-border bg-card p-5">
                                <Check className="mt-0.5 size-5 shrink-0 text-[#006c49] dark:text-[#6ffbbe]" />
                                <div>
                                    <h2 className="font-bold text-foreground">{p.title}</h2>
                                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{p.body}</p>
                                </div>
                            </div>
                        ))}
                    </div>

                    {s.note && (
                        <p className="mt-8 rounded-2xl border border-[#ffc220]/50 bg-[#ffc220]/10 p-5 text-sm text-foreground">{s.note}</p>
                    )}

                    <div className="mt-10 flex flex-wrap gap-3">
                        <Link href="/signup" className="inline-flex rounded-full bg-[#003527] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#003527]/90 dark:bg-[#6ffbbe] dark:text-[#003527]">
                            Start free
                        </Link>
                        <Link href="/pricing" className="inline-flex rounded-full border border-border px-5 py-2.5 text-sm font-semibold text-foreground hover:border-[#006c49]/40">
                            See prices
                        </Link>
                        <Link href="/contact" className="inline-flex rounded-full border border-border px-5 py-2.5 text-sm font-semibold text-foreground hover:border-[#006c49]/40">
                            Talk to us
                        </Link>
                    </div>
                </div>
            </main>
        </PublicShell>
    );
}
