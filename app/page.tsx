import { cookies, headers } from "next/headers";
import { ModuleGateway } from "./components/landing/module-gateway";
import { HomeLanding } from "./components/landing/home-landing";
import { verifyAccessToken } from "@/server/auth/token-service";

/**
 * "/" is the homepage for signed-out web visitors. Signed-in users and the
 * desktop app (its window opens here) get the Navigator, so shops start working at once.
 */
export default async function StartPage() {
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

  const inDesktopApp = /\bElectron\//.test((await headers()).get("user-agent") ?? "");

  if (isAuthenticated || inDesktopApp) {
    return <ModuleGateway isAuthenticated={isAuthenticated} />;
  }
  return <HomeLanding isAuthenticated={false} />;
}
