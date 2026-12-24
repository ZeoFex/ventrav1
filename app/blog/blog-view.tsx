import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { POSTS } from "./posts";

export function BlogView() {
  return (
    <main className="flex-1 px-4 pb-24 pt-12 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">Blog</h1>
        <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
          Practical advice for running a shop: stock, money, staff and customers.
        </p>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {POSTS.map((post) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              className="group flex flex-col rounded-2xl border border-border bg-card p-6 transition-colors hover:border-[#006c49]/40"
            >
              <p className="text-xs font-medium text-muted-foreground">
                {post.date} · {post.readMinutes} min read
              </p>
              <h2 className="mt-3 text-lg font-bold leading-snug text-foreground">{post.title}</h2>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{post.summary}</p>
              <span className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-[#006c49] dark:text-[#6ffbbe]">
                Read it
                <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
