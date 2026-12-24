import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT, LegalPage, Mail, type LegalSection } from "@/app/components/legal/legal-page";

export const metadata: Metadata = {
    title: "Billing and Refunds",
    description: "How VentraPOS plans are paid for, what happens when paid time ends, and when you can get your money back.",
    alternates: { canonical: "/refunds" },
};

const sections: LegalSection[] = [
    {
        id: "how-you-pay",
        title: "How you pay",
        body: (
            <>
                <ul>
                    <li>Starter is free for as long as you use it.</li>
                    <li>Shop and Growth are paid in advance, for one, six or twelve months. Six months costs 10% less, and twelve months costs the same as ten.</li>
                    <li>You pay by mobile money or card through Paystack. Prices on the <Link href="/pricing">pricing page</Link> include VAT, so you pay what you see.</li>
                    <li>Extra branches added to your plan are charged for the same period as the plan.</li>
                    <li>We email the account owner a confirmation after each payment.</li>
                </ul>
            </>
        ),
    },
    {
        id: "trial",
        title: "Free trial",
        body: (
            <p>
                Shop and Growth come with 14 days free. We do not ask for payment details to start, and nothing is charged when the trial ends.
                If you do not pay, the paid features stop and your records stay.
            </p>
        ),
    },
    {
        id: "no-auto-renew",
        title: "No automatic renewal",
        body: (
            <p>
                We never charge you on our own. Seven days before your paid time ends, we send a reminder. When it ends, paid features stop
                until you pay again. Your products, sales and reports are kept.
            </p>
        ),
    },
    {
        id: "changing-plan",
        title: "Paying early or changing plan",
        body: (
            <p>
                If you pay before your current time ends, the new months are added on top, so you lose nothing. If you pay for a different plan,
                it starts straight away and the time you had left carries over to it.
            </p>
        ),
    },
    {
        id: "refunds",
        title: "When you get money back",
        body: (
            <>
                <ul>
                    <li><strong>Charged twice, or charged the wrong amount:</strong> we refund the extra in full.</li>
                    <li><strong>Paid, but your plan did not start:</strong> we either start it or refund you in full, whichever you prefer.</li>
                    <li>
                        <strong>Changed your mind:</strong> if you ask within 7 days of your first payment on a plan, we refund it in full. After 7
                        days, and for later payments, we do not refund unused time, but your plan keeps working until its end date.
                    </li>
                    <li><strong>We close your account without you breaking these terms:</strong> we refund the unused full months.</li>
                </ul>
                <p>Refunds go back the way you paid, through Paystack. How long they take to arrive depends on your bank or mobile money provider.</p>
            </>
        ),
    },
    {
        id: "ask",
        title: "How to ask for a refund",
        body: (
            <p>
                Email <Mail to={CONTACT.billing} /> from the account owner&apos;s email address. Include your shop name, the date and amount, and the
                Paystack reference from your receipt. We will reply to let you know whether the refund is approved.
            </p>
        ),
    },
    {
        id: "pro",
        title: "Pro and custom work",
        body: (
            <p>
                If you hire us to run VentraPOS with you or to build a custom system, the price, payment dates and refund terms are written in the
                quote you accept. That quote takes priority over this page.
            </p>
        ),
    },
];

export default function RefundsPage() {
    return (
        <LegalPage
            path="/refunds"
            title="Billing and Refunds"
            intro="How paying for VentraPOS works, and when you can get your money back."
            summary={[
                "You pay in advance, by mobile money or card. Nothing renews on its own.",
                "Double charges and failed plan starts are refunded in full.",
                "Changed your mind? Ask within 7 days of your first payment on a plan for a full refund.",
                "When paid time ends, your records stay.",
            ]}
            sections={sections}
        />
    );
}
