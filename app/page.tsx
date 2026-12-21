import type { Metadata } from "next";
import { cookies } from "next/headers";
import { ModuleGateway } from "./components/landing/module-gateway";
import { verifyAccessToken } from "@/server/auth/token-service";

export const metadata: Metadata = {
  title: "Modules",
  description:
    "Choose a VentraPOS module. Shop tools ask you to sign in. Prices open the packages, and features open what each plan includes.",
};

export default async function GatewayPage() {
  const cookieStore = await cookies();
  const token = (await cookieStore).get("__ventra_at")?.value;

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
