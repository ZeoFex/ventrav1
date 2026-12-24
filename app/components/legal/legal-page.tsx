import Link from "next/link";
import type { ReactNode } from "react";
import { PublicShell } from "@/app/components/landing/public-shell";
import { BILLING_EMAIL, HELLO_EMAIL, SUPPORT_EMAIL } from "@/app/lib/contact-emails";

export type LegalSection = { id: string; title: string; body: ReactNode };

export const LEGAL_PAGES = [
    { href: "/privacy", label: "Privacy Policy" },
    { href: "/terms", label: "Terms of Service" },
    { href: "/refunds", label: "Billing and Refunds" },
    { href: "/cookies", label: "Cookies" },
] as const;

export const LEGAL_UPDATED = "24 December 2026";

/** Shared layout for the policy pages: title, short summary, contents list, numbered sections. */
export function LegalPage({
    path,
    title,
    intro,
    summary,
    sections,
}: {
    path: string;
    title: string;
    intro: string;
    summary: string[];
    sections: LegalSection[];
}) {
    return (
        <PublicShell>
            <main className="flex-1 px-4 pb-20 pt-10 sm:px-6">
                <div className="mx-auto max-w-3xl">
                    <nav aria-label="Policies" className="mb-8 flex flex-wrap gap-2 text-sm">
                        {LEGAL_PAGES.map((p) => (
                            <Link
                                key={p.href}
                                href={p.href}
                                aria-current={p.href === path ? "page" : undefined}
                                className={
                                    p.href === path
                                        ? "rounded-full bg-[#003527] px-3 py-1.5 font-semibold text-white dark:bg-[#6ffbbe] dark:text-[#003527]"
                                        : "rounded-full border border-border px-3 py-1.5 text-muted-foreground hover:border-[#006c49]/40 hover:text-foreground"
                                }
                            >
                                {p.label}
                            </Link>
                        ))}
                    </nav>

                    <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">{title}</h1>
                    <p className="mt-2 text-sm text-muted-foreground">Last updated {LEGAL_UPDATED}</p>
                    <p className="mt-6 text-base leading-relaxed text-muted-foreground">{intro}</p>

                    <div className="mt-8 rounded-2xl border border-[#006c49]/20 bg-[#006c49]/5 p-5 dark:border-[#6ffbbe]/20 dark:bg-[#6ffbbe]/5">
                        <h2 className="text-sm font-bold uppercase tracking-wide text-[#006c49] dark:text-[#6ffbbe]">The short version</h2>
                        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-foreground">
                            {summary.map((s) => (
                                <li key={s}>{s}</li>
                            ))}
                        </ul>
                    </div>

                    <nav aria-label="On this page" className="mt-8">
                        <ol className="grid gap-1 text-sm sm:grid-cols-2">
                            {sections.map((s, i) => (
                                <li key={s.id}>
                                    <a href={`#${s.id}`} className="text-muted-foreground hover:text-[#006c49] dark:hover:text-[#6ffbbe]">
                                        {i + 1}. {s.title}
                                    </a>
                                </li>
                            ))}
                        </ol>
                    </nav>

                    <div className="mt-10 space-y-10">
                        {sections.map((s, i) => (
                            <section key={s.id} id={s.id} className="scroll-mt-24">
                                <h2 className="text-xl font-bold text-foreground">
                                    {i + 1}. {s.title}
                                </h2>
                                <div className="legal-body mt-3 space-y-3 text-[15px] leading-relaxed text-muted-foreground [&_a]:font-medium [&_a]:text-[#006c49] [&_a]:underline dark:[&_a]:text-[#6ffbbe] [&_li]:pl-1 [&_strong]:text-foreground [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
                                    {s.body}
                                </div>
                            </section>
                        ))}
                    </div>
                </div>
            </main>
        </PublicShell>
    );
}

export const CONTACT = {
    company: "ZeoFex Technologies",
    registered: "ZEOFEX TECHNOLOGIES, a business registered in Ghana (No. BN591250526)",
    address: "Abuakwa-Tanoso, Despite & Kessben Street, Kumasi, Ghana",
    phone: "+233 24 297 5483",
    phoneHref: "tel:+233242975483",
    support: SUPPORT_EMAIL,
    hello: HELLO_EMAIL,
    billing: BILLING_EMAIL,
    security: "security@zeofex.com",
} as const;

export function Mail({ to }: { to: string }) {
    return <a href={`mailto:${to}`}>{to}</a>;
}
