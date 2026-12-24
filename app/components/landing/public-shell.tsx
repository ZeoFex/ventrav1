import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { TopBar } from "./module-gateway";
import { SiteFooter } from "./site-footer";
import { NavigatorOverlayHost } from "@/app/components/navigator/navigator-overlay";
import { verifyAccessToken } from "@/server/auth/token-service";

async function signedIn(): Promise<boolean> {
    const token = (await cookies()).get("__ventra_at")?.value;
    if (!token) return false;
    try {
        await verifyAccessToken(token);
        return true;
    } catch {
        return false;
    }
}

/** Public page frame: the same top bar as the homepage (with the Navigator), the page, then the footer. */
export async function PublicShell({ children }: { children: ReactNode }) {
    const isAuthenticated = await signedIn();
    return (
        <div className="flex min-h-full flex-1 flex-col bg-background">
            <div className="sticky top-0 z-40">
                <TopBar isAuthenticated={isAuthenticated} />
            </div>
            <NavigatorOverlayHost isAuthenticated={isAuthenticated} />
            {children}
            <SiteFooter />
        </div>
    );
}
