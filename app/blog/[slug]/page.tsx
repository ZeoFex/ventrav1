import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter } from "@/app/components/landing/site-footer";
import { POSTS, findPost } from "../posts";

export function generateStaticParams() {
  return POSTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = findPost(slug);
  if (!post) return {};
  return { title: post.title, description: post.summary, alternates: { canonical: `/blog/${slug}` } };
}

/** Turns the post's paragraph list into headings, lists and paragraphs. */
function Body({ lines }: { lines: string[] }) {
  const out: React.ReactNode[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length) {
      out.push(
        <ul key={`l${out.length}`} className="list-disc space-y-1.5 pl-5">
          {list.map((i) => <li key={i}>{i}</li>)}
        </ul>,
      );
      list = [];
    }
  };
  for (const line of lines) {
    if (line.startsWith("- ")) { list.push(line.slice(2)); continue; }
    flush();
    if (line.startsWith("## ")) out.push(<h2 key={line} className="pt-4 text-xl font-bold text-foreground">{line.slice(3)}</h2>);
    else out.push(<p key={line}>{line}</p>);
  }
  flush();
  return <>{out}</>;
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = findPost(slug);
  if (!post) notFound();
  return (
    <div className="flex min-h-full flex-1 flex-col bg-background">
      <main className="flex-1 px-4 pb-24 pt-12 sm:px-6">
        <article className="mx-auto max-w-2xl">
          <Link href="/blog" className="text-sm font-medium text-[#006c49] hover:underline dark:text-[#6ffbbe]">Back to the blog</Link>
          <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-foreground sm:text-4xl">{post.title}</h1>
          <p className="mt-3 text-sm text-muted-foreground">VentraPOS team · {post.date} · {post.readMinutes} min read</p>
          <div className="mt-8 space-y-4 text-[16px] leading-relaxed text-muted-foreground">
            <Body lines={post.body} />
          </div>
          <div className="mt-12 rounded-2xl bg-[#003527] p-6 text-white">
            <p className="font-semibold">Try it in your own shop</p>
            <p className="mt-1 text-sm text-white/80">Starter is free, with no time limit.</p>
            <Link href="/signup" className="mt-4 inline-flex rounded-full bg-[#6ffbbe] px-5 py-2 text-sm font-bold text-[#003527]">Start free</Link>
          </div>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
