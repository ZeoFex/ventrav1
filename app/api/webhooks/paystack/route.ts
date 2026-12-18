import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { recordSuccessfulSubscriptionPayment } from "@/server/billing/apply-successful-subscription-payment";
import { extractDetailsFromReference } from "@/server/billing/billing-reference";
import { errorReport, reportIncident } from "@/server/monitoring/zeofex-monitor";

const secret = process.env.PAYSTACK_SECRET_KEY || "";

/**
 * Paystack webhook. A successful subscription charge (reference vpn_{businessId|guest}_{ts}_{plan}_{cycle})
 * goes through the same idempotent path as the status poll, so whichever arrives first applies it once.
 */
export async function POST(req: NextRequest) {
  try {
    const bodyStr = await req.text();
    const signature = req.headers.get("x-paystack-signature");
    if (!signature || !secret) {
      return NextResponse.json({ error: "Missing signature" }, { status: 401 });
    }

    const hash = crypto.createHmac("sha512", secret).update(bodyStr).digest("hex");
    if (hash.length !== signature.length || !crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(signature))) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    const event = JSON.parse(bodyStr);
    if (event.event === "charge.success" && extractDetailsFromReference(String(event.data?.reference ?? ""))) {
      const d = event.data;
      const result = await recordSuccessfulSubscriptionPayment({
        reference: String(d.reference),
        amountPesewas: Number(d.amount) || 0,
        feePesewas: Number(d.fees) || 0,
        channel: d.channel ?? null,
        paidAt: d.paid_at ? new Date(d.paid_at) : null,
        email: d.customer?.email ?? null,
        firstName: d.customer?.first_name ?? null,
        recordedVia: "paystack_webhook",
      });
      console.log(`[Webhook] ${d.reference}: ${result.applied ? "applied" : "already recorded"}`);
    }

    return NextResponse.json({ received: true }, { status: 200 });
  } catch (error) {
    console.error("[Paystack Webhook Error]", error);
    // A paid customer may not have been upgraded: tell engineering and Finance at once.
    await reportIncident(errorReport(error, { category: "PAYMENT", severity: "HIGH", url: "/api/webhooks/paystack", data: { stage: "webhook" } }));
    return NextResponse.json({ error: "Webhook Error" }, { status: 500 });
  }
}
