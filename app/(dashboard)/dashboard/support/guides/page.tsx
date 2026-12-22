import type { Metadata } from "next";
import { GuidesView } from "@/app/components/dashboard/support/guides-view";

export const metadata: Metadata = { title: "Video guides" };

export default function GuidesPage() {
    return <GuidesView />;
}
