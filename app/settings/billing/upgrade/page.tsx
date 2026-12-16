"use client";

import { useSession } from "@/app/components/auth/use-session";
import { PaymentFlow } from "@/app/components/billing/payment-flow";
import { LandingPricing } from "@/app/components/landing/pricing";
import type { BillingCycle, PlanId } from "@/config/plans";
import { Shield } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

/** Upgrade page: the same plans, prices and pay-ahead options as the public pricing page. */
export default function UpgradePage() {
  const { user, mutate } = useSession();
  const router = useRouter();
  const [choice, setChoice] = useState<{ plan: PlanId; cycle: BillingCycle } | null>(null);

  const currentPlan = (user?.plan as PlanId) || "starter";

  const handleSuccess = async () => {
    await mutate();
    router.push("/dashboard");
  };

  if (choice) {
    return (
      <div className="max-w-4xl mx-auto py-12 px-6">
        <button
          onClick={() => setChoice(null)}
          className="text-sm font-medium text-muted-foreground hover:text-foreground mb-8"
        >
          &larr; Back to plans
        </button>
        <PaymentFlow plan={choice.plan} cycle={choice.cycle} onSuccess={handleSuccess} />
      </div>
    );
  }

  return (
    <div>
      <div className="max-w-7xl mx-auto px-6 pt-6">
        <button
          onClick={() => router.back()}
          className="text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          &larr; Back
        </button>
      </div>
      <LandingPricing
        currentPlan={currentPlan}
        isPastDue={user?.subscriptionStatus === "past_due"}
        onSelectPlan={(plan, cycle) => setChoice({ plan, cycle })}
      />
      <div className="pb-12 text-center flex items-center justify-center gap-2 text-sm text-muted-foreground">
        <Shield className="size-4 opacity-70" />
        <span>Payments are securely processed via Paystack Mobile Money.</span>
      </div>
    </div>
  );
}
