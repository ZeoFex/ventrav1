import type { Metadata } from "next";
import { ForgotPasswordView } from "@/app/components/auth/forgot-password";

export const metadata: Metadata = {
  title: "Forgot Password",
  description: "Reset your VentraPOS account password by email or with a code sent by SMS.",
  robots: { index: false, follow: false },
};

type ForgotPasswordPageProps = {
  searchParams: Promise<{ as?: string }>;
};

export default async function ForgotPasswordPage({ searchParams }: ForgotPasswordPageProps) {
  const params = await searchParams;
  const initialType =
    params.as === "staff" || params.as === "customer" ? params.as : "owner";
  // key: a new ?as= value starts the flow again for that account type.
  return <ForgotPasswordView key={initialType} initialType={initialType} />;
}
