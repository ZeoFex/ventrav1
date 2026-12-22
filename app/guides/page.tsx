import type { Metadata } from "next";
import { GuidesView } from "@/app/components/dashboard/support/guides-view";
import { SiteFooter } from "@/app/components/landing/site-footer";

export const metadata: Metadata = {
    title: "Video guides",
    description: "Short videos that show you how to use VentraPOS: selling, stock, reports and more. Free to watch, no account needed.",
};

/** Public video guides: anyone can watch, signed in or not. */
export default function PublicGuidesPage() {
    return (
        <div className="flex min-h-screen flex-col bg-[#F5F5F5] text-foreground dark:bg-[#0a0a0a]">
            <div className="flex-1">
                <GuidesView backHref="/" backLabel="VentraPOS" />
            </div>
            <SiteFooter />
        </div>
    );
}
