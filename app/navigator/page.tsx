import type { Metadata } from "next";
import { cookies } from "next/headers";
import { ModuleGateway } from "../components/landing/module-gateway";
import { verifyAccessToken } from "@/server/auth/token-service";

export const metadata: Metadata = {
  title: "Navigator",
  description: "Every VentraPOS module on one screen. Shop tools ask you to sign in.",
};

/** The full-screen Navigator, for anyone (the homepage sits at "/" for signed-out visitors). */
export default async function NavigatorPage() {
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
  return <ModuleGateway isAuthenticated={isAuthenticated} />;
}
