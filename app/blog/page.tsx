import type { Metadata } from "next";
import { SiteFooter } from "@/app/components/landing/site-footer";
import { BlogView } from "./blog-view";

export const metadata: Metadata = {
  title: "Blog",
  description: "Practical advice for shop owners in Ghana: counting stock, knowing your profit, selling on credit and more.",
  alternates: { canonical: "/blog" },
};

export default function BlogPage() {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-background">
      <BlogView />
      <SiteFooter />
    </div>
  );
}
