import type { Metadata } from "next";
import { SiteFooter } from "@/app/components/landing/site-footer";
import { SuperadminDocsClient } from "./superadmin-docs-client";

export const metadata: Metadata = {
    title: "Superadmin platform API",
    description:
        "Platform key or superadmin Bearer JWT, GET /api/platform/overview, read lists, user and business writes, act-as, POST /api/superadmin/auth/login /accounts, and a browser GET sandbox for VentraPOS superadmin development.",
    robots: { index: false, follow: false },
};

export default function SuperadminDocsPage() {
    return (
        <div className="flex min-h-full flex-1 flex-col">
            <main className="flex-1 pt-8">
                <SuperadminDocsClient />
            </main>
            <SiteFooter />
        </div>
    );
}
