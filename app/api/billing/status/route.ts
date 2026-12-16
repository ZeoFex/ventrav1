import { NextRequest, NextResponse } from "next/server";
import { checkPendingCharge } from "@/lib/paystack";
import { getAccessTokenStringFromRequest } from "@/server/auth/api-request-auth";
import { verifyAccessToken } from "@/server/auth/token-service";
import { extractDetailsFromReference } from "@/server/billing/billing-reference";
import { recordSuccessfulSubscriptionPayment } from "@/server/billing/apply-successful-subscription-payment";

/**
 * GET /api/billing/status?reference=xxx
 *
 * Polls Paystack for the charge status. On success the payment is recorded once (by reference),
 * which extends the shop's plan; polling again, or the webhook arriving later, changes nothing.
 * A signed-in user can only settle charges made for their own business.
 */
export async function GET(req: NextRequest) {
  try {
    const token = getAccessTokenStringFromRequest(req);
    let payload: any = null;

    if (token) {
        try {
            payload = await verifyAccessToken(token);
        } catch {
            // ignore invalid token for status check (could be guest)
        }
    }

    const reference = req.nextUrl.searchParams.get("reference");
    if (!reference) {
      return NextResponse.json({ error: "Missing reference parameter" }, { status: 400 });
    }

    const parsedRef = extractDetailsFromReference(reference);
    if (!parsedRef) {
      return NextResponse.json({ error: "Unknown reference" }, { status: 400 });
    }
    if (parsedRef.businessId && parsedRef.businessId !== payload?.bid) {
      return NextResponse.json({ error: "This payment belongs to another account" }, { status: 403 });
    }

    const paystackResult = await checkPendingCharge(reference);

    if (paystackResult.status && paystackResult.data.status === "success") {
      const data = paystackResult.data as typeof paystackResult.data & { fees?: number; paid_at?: string; channel?: string };
      await recordSuccessfulSubscriptionPayment({
        reference,
        amountPesewas: data.amount ?? 0,
        feePesewas: data.fees ?? null,
        channel: data.channel ?? null,
        paidAt: data.paid_at ? new Date(data.paid_at) : null,
        email: parsedRef.businessId ? payload?.email : data.customer?.email,
        firstName: payload?.firstName ?? null,
        recordedVia: "paystack_status",
      });
    }

    return NextResponse.json(paystackResult);
  } catch (error: any) {
    console.error("[Paystack Status API Error]", error.message || error);
    return NextResponse.json(
      { error: "Failed to check payment status" },
      { status: 500 }
    );
  }
}
