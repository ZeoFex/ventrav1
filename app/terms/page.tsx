import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT, LegalPage, Mail, type LegalSection } from "@/app/components/legal/legal-page";

export const metadata: Metadata = {
    title: "Terms of Service",
    description: "The rules for using VentraPOS: accounts, plans and payment, your data, fair use, closing an account, and what happens if something goes wrong.",
    alternates: { canonical: "/terms" },
};

const sections: LegalSection[] = [
    {
        id: "agreement",
        title: "This agreement",
        body: (
            <p>
                These terms are an agreement between your business and {CONTACT.company} ({CONTACT.registered}), which makes VentraPOS. By
                creating an account or using VentraPOS, you agree to them. If you sign up for a shop or company, you confirm that you are
                allowed to agree for it.
            </p>
        ),
    },
    {
        id: "the-service",
        title: "What VentraPOS is",
        body: (
            <p>
                VentraPOS is online software for running a shop: selling at the till, stock, suppliers, expenses, staff, reports and an online
                shop page. It runs in a browser and as a desktop app, and keeps selling for up to three days without internet, then syncs. What
                you can use depends on your plan, shown on the <Link href="/pricing">pricing page</Link>. We add and improve features over time.
                If we remove a feature you pay for, we will tell you first.
            </p>
        ),
    },
    {
        id: "your-account",
        title: "Your account",
        body: (
            <ul>
                <li>The account owner must be 18 or older.</li>
                <li>Keep your details correct, especially your email and phone number, because that is how we reach you.</li>
                <li>You decide who on your staff gets an account and what they can do. You are responsible for what they do in VentraPOS.</li>
                <li>Keep your password and sign-in codes to yourself. Tell us straight away if you think someone else has used your account.</li>
            </ul>
        ),
    },
    {
        id: "plans",
        title: "Plans, trial and payment",
        body: (
            <>
                <ul>
                    <li>The Starter plan is free.</li>
                    <li>Paid plans come with a 14-day free trial. You do not need to pay to start it.</li>
                    <li>
                        Paid plans are paid in advance for one, six or twelve months, by mobile money or card through Paystack. Prices include
                        VAT.
                    </li>
                    <li>Plans do not renew on their own. We remind you before your paid time ends.</li>
                    <li>If paid time runs out, the paid features stop until you pay again. Your records stay.</li>
                    <li>We will give you at least 30 days&apos; notice before a price change. It applies from your next payment.</li>
                </ul>
                <p>
                    Refunds are covered in <Link href="/refunds">Billing and Refunds</Link>.
                </p>
            </>
        ),
    },
    {
        id: "your-data",
        title: "Your data",
        body: (
            <>
                <p>
                    Your shop owns the records it puts into VentraPOS. We use them only to run the service for you, as set out in our{" "}
                    <Link href="/privacy">Privacy Policy</Link>.
                </p>
                <p>
                    You are responsible for the personal data of your customers and staff that you keep in VentraPOS. That means having a good
                    reason to keep it and answering their questions about it.
                </p>
            </>
        ),
    },
    {
        id: "fair-use",
        title: "What you must not do",
        body: (
            <ul>
                <li>Use VentraPOS for anything illegal, including selling banned goods or hiding sales from tax.</li>
                <li>Send spam or misleading messages to customers through VentraPOS.</li>
                <li>Try to break into, overload or test the security of VentraPOS without our written permission.</li>
                <li>Copy, resell or rent out VentraPOS, or use it to build a competing product.</li>
                <li>Sign up shops you do not run, or use fake shops, to earn referral or promoter pay.</li>
            </ul>
        ),
    },
    {
        id: "tax-and-records",
        title: "Tax and records",
        body: (
            <>
                <p>
                    VentraPOS helps you keep records. It does not give tax, legal or accounting advice. You are responsible for your own tax
                    returns and for checking that your prices, VAT and receipts are right.
                </p>
                <p>
                    If you sell offline, connect the device to the internet before clearing it or signing out, or the sales that have not synced
                    will be lost.
                </p>
            </>
        ),
    },
    {
        id: "closing",
        title: "Closing or suspending an account",
        body: (
            <>
                <p>
                    You can stop using VentraPOS at any time. To close your account and have your records deleted, email{" "}
                    <Mail to={CONTACT.support} /> from the owner&apos;s email address.
                </p>
                <p>
                    We may suspend or close an account that breaks these terms, is used for fraud, or puts other shops at risk. Where we can, we
                    will warn you first and give you time to put it right.
                </p>
            </>
        ),
    },
    {
        id: "availability",
        title: "Availability and support",
        body: (
            <p>
                We work to keep VentraPOS running at all times, but we cannot promise it will never go down. Internet, power or device problems
                on your side are outside our control, which is why the till keeps working offline. For help, use the support chat in the
                dashboard, email <Mail to={CONTACT.support} /> or call <a href={CONTACT.phoneHref}>{CONTACT.phone}</a>.
            </p>
        ),
    },
    {
        id: "our-software",
        title: "Our software",
        body: (
            <p>
                ZeoFex Technologies owns VentraPOS, its code, design, name and logo. Your plan gives you the right to use it while your account is
                open. It does not give you ownership of any part of it.
            </p>
        ),
    },
    {
        id: "liability",
        title: "If something goes wrong",
        body: (
            <>
                <p>
                    VentraPOS is provided as it is. As far as Ghanaian law allows, we are not responsible for lost profits, lost sales or other
                    indirect losses, and our total responsibility to you is limited to what you paid us in the three months before the problem.
                </p>
                <p>Nothing in these terms takes away rights you have under Ghanaian law that cannot be taken away by agreement.</p>
            </>
        ),
    },
    {
        id: "changes",
        title: "Changes to these terms",
        body: (
            <p>
                If we change these terms in a way that matters, we will email account owners before the change takes effect. If you keep using
                VentraPOS after that date, the new terms apply.
            </p>
        ),
    },
    {
        id: "law",
        title: "Law and disputes",
        body: (
            <p>
                These terms are governed by the laws of Ghana. If you have a complaint, contact us first and we will try to settle it with you.
                If it is not settled within 30 days, either of us may take it to the courts of Ghana.
            </p>
        ),
    },
    {
        id: "contact",
        title: "Contact us",
        body: (
            <ul>
                <li>Support: <Mail to={CONTACT.support} /></li>
                <li>Billing: <Mail to={CONTACT.billing} /></li>
                <li>Phone: <a href={CONTACT.phoneHref}>{CONTACT.phone}</a></li>
                <li>Address: {CONTACT.address}</li>
            </ul>
        ),
    },
];

export default function TermsPage() {
    return (
        <LegalPage
            path="/terms"
            title="Terms of Service"
            intro="These are the rules for using VentraPOS. We have kept them as short and plain as we can."
            summary={[
                "Starter is free. Paid plans have a 14-day free trial and are paid in advance.",
                "Plans never renew or charge you on their own.",
                "Your shop owns its records.",
                "You are responsible for your staff's accounts and your own tax.",
                "Ghanaian law applies.",
            ]}
            sections={sections}
        />
    );
}
