"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, PlayCircle, Search } from "lucide-react";
import { formatDuration, GuidePlayerDialog, type GuideVideo } from "@/app/components/guides/guide-player";
import { cn } from "@/lib/utils";

/** VentraPOS how-to videos published by the platform team, grouped by topic. */
export function GuidesView({
    backHref = "/dashboard/support",
    backLabel = "Support",
}: {
    backHref?: string;
    backLabel?: string;
} = {}) {
    const [items, setItems] = useState<GuideVideo[]>([]);
    const [categories, setCategories] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [active, setActive] = useState("All");
    const [q, setQ] = useState("");
    const [playing, setPlaying] = useState<GuideVideo | null>(null);

    useEffect(() => {
        let cancelled = false;
        fetch("/api/tutorials", { cache: "no-store" })
            .then(async (res) => {
                const data = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(data.error ?? "Could not load guides");
                if (!cancelled) {
                    setItems(data.items);
                    setCategories(data.categories);
                }
            })
            .catch((err) => !cancelled && setError(err instanceof Error ? err.message : "Could not load guides"))
            .finally(() => !cancelled && setLoading(false));
        return () => {
            cancelled = true;
        };
    }, []);

    const play = (g: GuideVideo) => {
        setPlaying(g);
        void fetch(`/api/tutorials/${g.id}/view`, { method: "POST" }).catch(() => undefined);
    };

    const filtered = useMemo(() => {
        const term = q.trim().toLowerCase();
        return items.filter(
            (g) =>
                (active === "All" || g.category === active) &&
                (!term || g.title.toLowerCase().includes(term) || (g.description ?? "").toLowerCase().includes(term))
        );
    }, [items, active, q]);

    const featured = items[0];
    const showFeatured = Boolean(featured) && active === "All" && !q.trim();

    const groups = useMemo(() => {
        const rest = showFeatured && featured ? filtered.filter((g) => g.id !== featured.id) : filtered;
        const order = categories.length ? categories : Array.from(new Set(rest.map((g) => g.category)));
        return order
            .map((c) => ({ category: c, items: rest.filter((g) => g.category === c) }))
            .filter((g) => g.items.length > 0);
    }, [filtered, categories, showFeatured, featured]);

    const usedCategories = categories.filter((c) => items.some((g) => g.category === c));

    return (
        <main className="min-h-full bg-[#F5F5F5] px-4 py-6 sm:px-6 lg:px-8 lg:py-8 dark:bg-[#0a0a0a]">
            <div className="mx-auto max-w-6xl">
                <Link
                    href={backHref}
                    className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
                >
                    <ArrowLeft className="size-4" /> {backLabel}
                </Link>

                <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-foreground">
                            Video guides
                        </h1>
                        <p className="mt-1 text-[15px] text-muted-foreground">
                            Short videos that show you how to get things done in VentraPOS.
                        </p>
                    </div>
                    <label className="relative w-full sm:w-72">
                        <span className="sr-only">Search guides</span>
                        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                        <input
                            value={q}
                            onChange={(e) => setQ(e.target.value)}
                            placeholder="Search guides…"
                            className="h-10 w-full rounded-full border border-[#e5e5e5] bg-white pl-9 pr-4 text-sm text-foreground outline-none focus:border-[#95d3ba] focus:ring-2 focus:ring-[#95d3ba]/25 dark:border-white/[0.1] dark:bg-[#141414]"
                        />
                    </label>
                </div>

                {loading ? (
                    <div className="mt-16 flex items-center justify-center gap-2 text-sm text-muted-foreground">
                        <Loader2 className="size-4 animate-spin" /> Loading guides…
                    </div>
                ) : error ? (
                    <p className="mt-8 rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">{error}</p>
                ) : items.length === 0 ? (
                    <div className="mt-10 rounded-2xl border border-dashed border-[#d4d4d4] bg-white px-6 py-16 text-center dark:border-white/[0.1] dark:bg-[#141414]">
                        <PlayCircle className="mx-auto size-10 text-muted-foreground/50" />
                        <p className="mt-3 font-semibold text-foreground">Guides are on the way</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Our team is recording how-to videos. Meanwhile, try the{" "}
                            <Link href="/help" className="font-medium text-[#006c49] hover:underline dark:text-[#6ffbbe]">
                                Help Centre
                            </Link>{" "}
                            or ask Zuri.
                        </p>
                    </div>
                ) : (
                    <>
                        {showFeatured && featured ? (
                            <div className="mt-8">
                                <GuideLink guide={featured} onPlay={play} eyebrow={`Start here · ${featured.category}`} large />
                            </div>
                        ) : null}

                        <div className="mt-6 flex gap-2 overflow-x-auto pb-1">
                            {["All", ...usedCategories].map((c) => (
                                <button
                                    key={c}
                                    type="button"
                                    onClick={() => setActive(c)}
                                    className={cn(
                                        "shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors",
                                        active === c
                                            ? "border-[#003527] bg-[#003527] text-white dark:border-[#6ffbbe] dark:bg-[#6ffbbe] dark:text-[#003527]"
                                            : "border-[#e5e5e5] bg-white text-foreground hover:bg-[#f0f0f0] dark:border-white/[0.1] dark:bg-[#141414]"
                                    )}
                                >
                                    {c}
                                </button>
                            ))}
                        </div>

                        {groups.length === 0 ? (
                            showFeatured ? null : <p className="mt-10 text-center text-sm text-muted-foreground">No guides match your search.</p>
                        ) : (
                            groups.map((group) => (
                                <section key={group.category} className="mt-10">
                                    <h2 className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#006c49] dark:text-[#6ffbbe]">
                                        {group.category}{" "}
                                        <span className="font-normal text-muted-foreground">· {group.items.length}</span>
                                    </h2>
                                    <ul className="divide-y divide-[#e5e5e5] border-y border-[#e5e5e5] dark:divide-white/[0.08] dark:border-white/[0.08]">
                                        {group.items.map((g) => (
                                            <li key={g.id} className="py-4">
                                                <GuideLink guide={g} onPlay={play} />
                                            </li>
                                        ))}
                                    </ul>
                                </section>
                            ))
                        )}
                    </>
                )}
            </div>
            <GuidePlayerDialog guide={playing} onClose={() => setPlaying(null)} />
        </main>
    );
}

/** One guide as a text link: the title is the hyperlink, clicking it plays the video. */
function GuideLink({
    guide,
    onPlay,
    eyebrow,
    large = false,
}: {
    guide: GuideVideo;
    onPlay: (g: GuideVideo) => void;
    eyebrow?: string;
    large?: boolean;
}) {
    const length = formatDuration(guide.durationSeconds);
    return (
        <div>
            {eyebrow ? (
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#006c49] dark:text-[#6ffbbe]">
                    {eyebrow}
                </p>
            ) : null}
            <button
                type="button"
                onClick={() => onPlay(guide)}
                className={cn(
                    "text-left font-[family-name:var(--font-display)] font-semibold text-foreground underline decoration-1 underline-offset-4 hover:text-[#006c49] focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#95d3ba] dark:hover:text-[#6ffbbe]",
                    large ? "text-2xl leading-snug" : "text-[16px] leading-snug"
                )}
            >
                {guide.title}
            </button>
            {guide.description ? (
                <p className={cn("mt-1.5 text-muted-foreground", large ? "text-[15px]" : "text-[13.5px]")}>{guide.description}</p>
            ) : null}
            {length ? (
                <p className="mt-1.5 inline-flex items-center gap-1 text-[12px] text-muted-foreground">
                    <PlayCircle className="size-3.5" /> {length}
                </p>
            ) : null}
        </div>
    );
}
