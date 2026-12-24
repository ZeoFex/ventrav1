import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT, LegalPage, Mail, type LegalSection } from "@/app/components/legal/legal-page";

export const metadata: Metadata = {
    title: "Privacy Policy",
    description: "What VentraPOS collects, why, who we share it with, how long we keep it, and how to get a copy or have it deleted.",
    alternates: { canonical: "/privacy" },
};

const sections: LegalSection[] = [
    {
        id: "who-we-are",
        title: "Who we are",
        body: (
            <>
                <p>
                    VentraPOS is made and run by {CONTACT.company} ({CONTACT.registered}). In this policy, &quot;we&quot; means ZeoFex
                    Technologies and &quot;you&quot; means the person or shop using VentraPOS.
                </p>
                <p>
                    Your shop keeps records about other people too: customers, staff and suppliers. For those records, your shop decides what to
                    keep and why, and we store and process them for you. If one of your customers asks about their data, they should ask your
                    shop first. We will help you answer.
                </p>
            </>
        ),
    },
    {
        id: "what-we-collect",
        title: "What we collect",
        body: (
            <>
                <ul>
                    <li>
                        <strong>Your account:</strong> your name, email address, phone number, password (stored only as a one-way hash, never as
                        text), your shop&apos;s name, address and branches.
                    </li>
                    <li>
                        <strong>What you put into VentraPOS:</strong> products, prices, stock counts, expiry dates, sales, receipts, refunds,
                        expenses, suppliers and supply orders, customer records, staff accounts and their shifts.
                    </li>
                    <li>
                        <strong>Your online shop:</strong> if you turn on your shop page, the people who order from it give us their name, phone
                        number, delivery address and what they ordered, and we pass these to your shop.
                    </li>
                    <li>
                        <strong>Payments for your plan:</strong> the plan, amount, date and Paystack reference. Paystack handles the card or
                        mobile money details. We never see or store your card number or MoMo PIN.
                    </li>
                    <li>
                        <strong>Messages to us:</strong> support chats, contact forms, reviews you write and emails you send.
                    </li>
                    <li>
                        <strong>Device and usage details:</strong> IP address, browser, device type, pages opened and error reports, so we can
                        keep the system working and fix faults.
                    </li>
                    <li>
                        <strong>Referral and promoter codes:</strong> if you signed up with a code, we record the code so the person who brought
                        your shop can be credited.
                    </li>
                </ul>
            </>
        ),
    },
    {
        id: "how-we-use-it",
        title: "How we use it",
        body: (
            <ul>
                <li>To run your account and every part of VentraPOS you use, including the POS, stock, reports and your shop page.</li>
                <li>To send sign-in codes, password resets, order alerts and plan reminders, by email or SMS.</li>
                <li>To take payment for your plan and remind you before it ends.</li>
                <li>To answer support requests and fix problems you or the system report.</li>
                <li>To keep accounts safe, stop misuse and meet our duties under Ghanaian law.</li>
                <li>
                    To count which shops a promoter or staff member brought in, so they can be paid. We share only the shop&apos;s name, sign-up
                    date, whether its email and phone are confirmed, and counts of products and sales. We do not share what you sold or to whom.
                </li>
                <li>
                    To improve VentraPOS, using totals across many shops (for example, how many shops use a feature). We do not sell this or use
                    it to advertise to you.
                </li>
            </ul>
        ),
    },
    {
        id: "zuri",
        title: "Zuri, the in-app assistant",
        body: (
            <p>
                When you ask Zuri a question, your question and the shop figures it needs to answer (for example, today&apos;s sales or low
                stock) are sent to Groq, the company that runs the language model behind Zuri. Groq uses them to write the answer. If you do not
                want this, do not use Zuri. Every other part of VentraPOS works without it.
            </p>
        ),
    },
    {
        id: "sharing",
        title: "Who we share it with",
        body: (
            <>
                <p>We do not sell your data, and we do not share it with advertisers. We use these companies to run VentraPOS:</p>
                <ul>
                    <li><strong>Vercel</strong> hosts the website and app, and gives us page speed and visit counts.</li>
                    <li><strong>Supabase</strong> runs the database where your shop&apos;s records are kept.</li>
                    <li><strong>Upstash</strong> keeps short-lived data such as sign-in limits and cached pages.</li>
                    <li><strong>UploadThing</strong> stores product and shop photos you upload.</li>
                    <li><strong>Resend</strong> sends our emails, and <strong>Agoo</strong> sends our SMS messages.</li>
                    <li><strong>Paystack</strong> takes plan payments by mobile money or card.</li>
                    <li><strong>Groq</strong> runs Zuri, as explained above.</li>
                    <li><strong>Google Workspace</strong> holds the emails you send to our support addresses.</li>
                </ul>
                <p>
                    Each of them gets only what it needs to do its job. Some of them keep data on servers outside Ghana. We may also share data
                    when a Ghanaian court or authority lawfully requires it, or to protect someone from harm or fraud.
                </p>
            </>
        ),
    },
    {
        id: "security",
        title: "How we protect it",
        body: (
            <ul>
                <li>All traffic to VentraPOS uses HTTPS.</li>
                <li>Passwords are hashed with Argon2. Nobody at ZeoFex can read them.</li>
                <li>Each shop&apos;s records are kept apart, and staff only see what their role allows.</li>
                <li>Sign-in attempts and code requests are limited, so passwords and codes cannot be guessed by trying many times.</li>
                <li>Only a small number of ZeoFex staff can reach the database, and only to run or fix the service.</li>
            </ul>
        ),
    },
    {
        id: "on-your-device",
        title: "Data kept on your device",
        body: (
            <p>
                So you can keep selling when the internet drops, VentraPOS keeps a copy of your products and unsent sales on the device in the
                browser&apos;s storage. Sales sync when you are back online. Anyone who can use that device can see this copy, so lock your
                device and sign out on shared computers. See <Link href="/cookies">Cookies</Link> for the full list.
            </p>
        ),
    },
    {
        id: "how-long",
        title: "How long we keep it",
        body: (
            <ul>
                <li>While your account is open, we keep your records so you can use them.</li>
                <li>If you ask us to close your account, we delete your shop&apos;s records within 30 days.</li>
                <li>We keep payment records for six years, because Ghana&apos;s Revenue Administration Act requires it.</li>
            </ul>
        ),
    },
    {
        id: "your-rights",
        title: "Your rights",
        body: (
            <>
                <p>Under Ghana&apos;s Data Protection Act, 2012 (Act 843), you can:</p>
                <ul>
                    <li>ask for a copy of the personal data we hold about you;</li>
                    <li>have wrong details corrected;</li>
                    <li>ask us to delete your data, unless the law says we must keep it;</li>
                    <li>tell us to stop sending you marketing messages;</li>
                    <li>complain to the Data Protection Commission of Ghana if you are not happy with how we answer.</li>
                </ul>
                <p>
                    You can download your sales, expenses and reports from the dashboard at any time. For anything else, email <Mail to={CONTACT.support} />.
                    We may ask you to prove the account is yours first.
                </p>
            </>
        ),
    },
    {
        id: "children",
        title: "Children",
        body: <p>Account owners must be 18 or older. We do not knowingly collect data from children.</p>,
    },
    {
        id: "changes",
        title: "Changes to this policy",
        body: (
            <p>
                If we change this policy in a way that matters, we will email account owners before the change takes effect and update the date
                at the top of this page.
            </p>
        ),
    },
    {
        id: "contact",
        title: "Contact us",
        body: (
            <ul>
                <li>Email: <Mail to={CONTACT.support} /></li>
                <li>Phone: <a href={CONTACT.phoneHref}>{CONTACT.phone}</a></li>
                <li>Address: {CONTACT.address}</li>
            </ul>
        ),
    },
];

export default function PrivacyPage() {
    return (
        <LegalPage
            path="/privacy"
            title="Privacy Policy"
            intro="This page explains what VentraPOS collects when you use it, why we need it, who else sees it, and what you can ask us to do with it."
            summary={[
                "We collect what we need to run your account and your shop's records.",
                "Your shop owns its records. You can download your reports whenever you like.",
                "We never sell your data or show you adverts.",
                "Card and MoMo details go to Paystack, not to us.",
                "Close your account and we delete your shop's records within 30 days.",
            ]}
            sections={sections}
        />
    );
}
