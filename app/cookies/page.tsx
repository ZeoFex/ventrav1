import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT, LegalPage, Mail, type LegalSection } from "@/app/components/legal/legal-page";

export const metadata: Metadata = {
    title: "Cookies",
    description: "The cookies and on-device storage VentraPOS uses, and why. No advertising cookies.",
    alternates: { canonical: "/cookies" },
};

const rows: { name: string; what: string; lasts: string }[] = [
    { name: "__ventra_at", what: "Keeps you signed in to the dashboard.", lasts: "Short, renewed while you work" },
    { name: "__ventra_rt", what: "Signs you back in without a password while your session is still valid.", lasts: "Until you sign out or it expires" },
    { name: "__ventra_branch", what: "Remembers which branch you are working in.", lasts: "Until you sign out" },
    { name: "__ventra_shopper", what: "Keeps a customer signed in on a shop's online page.", lasts: "Until they sign out or it expires" },
];

const sections: LegalSection[] = [
    {
        id: "cookies",
        title: "Cookies we set",
        body: (
            <>
                <p>We only use cookies that VentraPOS needs to work. We do not use advertising cookies or cookies that follow you to other websites.</p>
                <div className="overflow-x-auto rounded-xl border border-border">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-muted/60 text-foreground">
                            <tr>
                                <th className="px-3 py-2 font-semibold">Name</th>
                                <th className="px-3 py-2 font-semibold">What it does</th>
                                <th className="px-3 py-2 font-semibold">How long</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((r) => (
                                <tr key={r.name} className="border-t border-border">
                                    <td className="px-3 py-2 font-mono text-xs text-foreground">{r.name}</td>
                                    <td className="px-3 py-2">{r.what}</td>
                                    <td className="px-3 py-2">{r.lasts}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </>
        ),
    },
    {
        id: "device-storage",
        title: "Storage on your device",
        body: (
            <ul>
                <li><strong>Offline copy:</strong> your products and any sales not yet sent, so the till keeps working without internet.</li>
                <li><strong>Settings:</strong> small choices such as light or dark mode, grid or list view, and messages you chose to hide.</li>
                <li><strong>Shop cart:</strong> what a customer has put in their cart on a shop&apos;s online page.</li>
            </ul>
        ),
    },
    {
        id: "analytics",
        title: "Visit counts",
        body: (
            <p>
                Vercel Web Analytics and Speed Insights tell us how many people open each page and how fast it loads. They do not use cookies
                and do not identify you.
            </p>
        ),
    },
    {
        id: "control",
        title: "Turning them off",
        body: (
            <p>
                You can clear cookies and site data in your browser settings at any time. If you do, you will be signed out, and any sales that
                had not synced will be lost, so connect to the internet first. Read more in our <Link href="/privacy">Privacy Policy</Link>, or
                ask us at <Mail to={CONTACT.support} />.
            </p>
        ),
    },
];

export default function CookiesPage() {
    return (
        <LegalPage
            path="/cookies"
            title="Cookies"
            intro="What VentraPOS stores in your browser, and why."
            summary={[
                "Only the cookies needed to sign you in and remember your branch.",
                "No advertising or tracking cookies.",
                "An offline copy of your products and unsent sales stays on the device.",
            ]}
            sections={sections}
        />
    );
}
