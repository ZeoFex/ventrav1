import type { ReactNode } from "react";
import { AuthBackdrop } from "@/app/components/auth/auth-backdrop";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <AuthBackdrop />
      {children}
    </>
  );
}
