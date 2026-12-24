import type { Metadata } from "next";
import { PublicShell } from "@/app/components/landing/public-shell";

export const metadata: Metadata = {
    title: "What's new",
    description: "Recent changes to VentraPOS.",
    alternates: { canonical: "/changelog" },
};

/** Newest first. Write each line for shop owners: what changed for them, not how it was built. */
const ENTRIES: { date: string; items: string[] }[] = [
    {
        date: "24 December 2026",
        items: [
            "New homepage that explains what VentraPOS does.",
            "The Navigator now opens from every page: use the button at the top, the Navigator menu, or Alt+N.",
            "Products can have an optional expiry date. Those items show up in Expiring stock.",
            "Shop owners can confirm their phone number with a text message code.",
            "Product photos in barcode search no longer squash the product names.",
            "New Privacy, Terms, Billing and Refunds, Cookies, Hardware and shop-type pages.",
        ],
    },
    {
        date: "22 December 2026",
        items: [
            "Download button on every page, with install steps for Windows, Mac, Linux, iPhone and iPad.",
            "Desktop app 0.2.4: opens on the Modules page, keeps your online shop page working offline, and now runs on Mac.",
            "Supplier amounts with commas, like 1,250, now save correctly.",
            "Failed photo uploads now show an error instead of failing quietly.",
            "Messages sent through the contact form get an email to say we received them.",
        ],
    },
    {
        date: "21 December 2026",
        items: [
            "The desktop app keeps selling for up to three days without internet.",
            "Enter a referral code when you sign up.",
            "The Shop plan now allows up to two branches.",
        ],
    },
    {
        date: "19 December 2026",
        items: [
            "Barcodes scan at any angle, and you can pair a phone as a scanner for a laptop.",
            "Barcode labels sized for retail label printers.",
            "Online orders: unread badge, one-tap add to cart, and customer names on receipts.",
            "All Branches shows a card for each branch instead of a blank page.",
        ],
    },
];

export default function ChangelogPage() {
    return (
        <PublicShell>
            <main className="flex-1 px-4 pb-20 pt-12 sm:px-6">
                <div className="mx-auto max-w-3xl">
                    <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">What&apos;s new</h1>
                    <p className="mt-4 text-lg text-muted-foreground">Changes to VentraPOS, newest first.</p>
                    <ol className="mt-10 space-y-10 border-l border-border pl-6">
                        {ENTRIES.map((e) => (
                            <li key={e.date} className="relative">
                                <span className="absolute -left-[31px] top-1.5 size-3 rounded-full bg-[#006c49] ring-4 ring-background dark:bg-[#6ffbbe]" />
                                <h2 className="text-lg font-bold text-foreground">{e.date}</h2>
                                <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed text-muted-foreground">
                                    {e.items.map((i) => (
                                        <li key={i}>{i}</li>
                                    ))}
                                </ul>
                            </li>
                        ))}
                    </ol>
                </div>
            </main>
        </PublicShell>
    );
}
