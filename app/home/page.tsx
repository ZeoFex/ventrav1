import type { Metadata } from "next";
import { cookies } from "next/headers";
import { HomeLanding } from "../components/landing/home-landing";
import { verifyAccessToken } from "@/server/auth/token-service";

export const metadata: Metadata = {
  title: "Home",
  description:
    "VentraPOS homepage. Manage sales, inventory, staff, and analytics from one place.",
};

export default async function HomePage() {
  const token = (await cookies()).get("__ventra_at")?.value;

  let isAuthenticated = false;
  if (token) {
    try {
      await verifyAccessToken(token);
      isAuthenticated = true;
    } catch {
      // invalid token
    }
  }

  return <HomeLanding isAuthenticated={isAuthenticated} />;
}
