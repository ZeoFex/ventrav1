"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
    ArrowDown,
    ArrowUp,
    Eye,
    Link2,
    Loader2,
    Pencil,
    Plus,
    Trash2,
    UploadCloud,
    X,
} from "lucide-react";
import { UploadDropzone, UploadButton } from "@/app/utils/uploadthing";
import { GuidePlayerDialog, GuideThumb, formatDuration, type GuideVideo } from "@/app/components/guides/guide-player";
import { cn } from "@/lib/utils";
import { authHeaders } from "./catalog-admin-utils";

type Guide = GuideVideo & {
    sortOrder: number;
    isPublished: boolean;
    viewCount: number;
    createdAt: string;
};

type Draft = {
    id?: string;
    title: string;
    description: string;
    category: string;
    mode: "upload" | "link";
    videoUrl: string;
    thumbnailUrl: string;
    durationSeconds: number | null;
    isPublished: boolean;
};

const SOURCE_LABEL: Record<Guide["source"], string> = {
    upload: "Uploaded",
    youtube: "YouTube",
    vimeo: "Vimeo",
    link: "Link",
};

function ytThumb(url: string): string | null {
    try {
        const u = new URL(url);
        const host = u.hostname.replace(/^www\.|^m\./, "");
        const id =
            host === "youtu.be"
                ? u.pathname.slice(1)
                : host === "youtube.com"
                  ? u.searchParams.get("v") ?? u.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]+)/)?.[1]
                  : null;
        return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
    } catch {
        return null;
    }
}

/** Read a video's length in the browser so admins don't have to type it. */
function probeDuration(url: string): Promise<number | null> {
    return new Promise((resolve) => {
        const v = document.createElement("video");
        v.preload = "metadata";
        v.onloadedmetadata = () => resolve(Number.isFinite(v.duration) ? Math.round(v.duration) : null);
        v.onerror = () => resolve(null);
        v.src = url;
    });
}

export function CatalogGuidesPanel({ token, reloadKey = 0 }: { token: string; reloadKey?: number }) {
    const [items, setItems] = useState<Guide[]>([]);
    const [categories, setCategories] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [filter, setFilter] = useState<string>("All");
    const [draft, setDraft] = useState<Draft | null>(null);
    const [preview, setPreview] = useState<Guide | null>(null);
    const [busyId, setBusyId] = useState<string | null>(null);

    const call = useCallback(
        async (path: string, method = "GET", body?: unknown) => {
            const res = await fetch(path, {
                method,
                headers: { ...authHeaders(token), "Content-Type": "application/json" },
                body: body === undefined ? undefined : JSON.stringify(body),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
            return data;
        },
        [token]
    );

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await call("/api/platform/tutorials");
            setItems(data.items);
            setCategories(data.categories);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not load guides");
        } finally {
            setLoading(false);
        }
    }, [call]);

    useEffect(() => {
        void load();
    }, [load, reloadKey]);

    const visible = useMemo(
        () => (filter === "All" ? items : items.filter((g) => g.category === filter)),
        [items, filter]
    );

    const act = async (id: string, fn: () => Promise<unknown>) => {
        setBusyId(id);
        setError(null);
        try {
            await fn();
            await load();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Something went wrong");
        } finally {
            setBusyId(null);
        }
    };

    const startNew = () =>
        setDraft({
            title: "",
            description: "",
            category: categories[0] ?? "Getting started",
            mode: "upload",
            videoUrl: "",
            thumbnailUrl: "",
            durationSeconds: null,
            isPublished: true,
        });

    const startEdit = (g: Guide) =>
        setDraft({
            id: g.id,
            title: g.title,
            description: g.description ?? "",
            category: g.category,
            mode: g.source === "upload" ? "upload" : "link",
            videoUrl: g.videoUrl,
            thumbnailUrl: g.source === "youtube" ? "" : (g.thumbnailUrl ?? ""),
            durationSeconds: g.durationSeconds,
            isPublished: g.isPublished,
        });

    const published = items.filter((g) => g.isPublished).length;
    const views = items.reduce((n, g) => n + g.viewCount, 0);

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-4 text-[13px] text-muted-foreground">
                    <span>
                        <b className="font-semibold tabular-nums text-foreground">{items.length}</b> guides
                    </span>
                    <span>
                        <b className="font-semibold tabular-nums text-foreground">{published}</b> published
                    </span>
                    <span>
                        <b className="font-semibold tabular-nums text-foreground">{views.toLocaleString()}</b> plays
                    </span>
                </div>
                <button
                    type="button"
                    onClick={startNew}
                    className="inline-flex h-9 items-center gap-2 rounded-full bg-[#003527] px-4 text-[13px] font-semibold text-white hover:brightness-110 dark:bg-[#6ffbbe] dark:text-[#003527]"
                >
                    <Plus className="size-4" /> Add guide
                </button>
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1">
                {["All", ...categories].map((c) => {
                    const n = c === "All" ? items.length : items.filter((g) => g.category === c).length;
                    return (
                        <button
                            key={c}
                            type="button"
                            onClick={() => setFilter(c)}
                            className={cn(
                                "shrink-0 rounded-full border px-3 py-1.5 text-[12.5px] transition-colors",
                                filter === c
                                    ? "border-[#003527] bg-[#003527] text-white dark:border-[#6ffbbe] dark:bg-[#6ffbbe] dark:text-[#003527]"
                                    : "border-[var(--admin-line)] bg-card text-foreground hover:bg-[var(--admin-canvas)]"
                            )}
                        >
                            {c} <span className="ml-1 tabular-nums opacity-60">{n}</span>
                        </button>
                    );
                })}
            </div>

            {error ? (
                <p className="rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
                    {error}
                </p>
            ) : null}

            <div className="overflow-x-auto rounded-xl border bg-card">
                {loading ? (
                    <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
                        <Loader2 className="size-4 animate-spin" /> Loading guides…
                    </div>
                ) : visible.length === 0 ? (
                    <div className="px-6 py-16 text-center">
                        <UploadCloud className="mx-auto size-9 text-muted-foreground/50" />
                        <p className="mt-3 text-sm font-semibold text-foreground">No guides yet</p>
                        <p className="mt-1 text-[13px] text-muted-foreground">
                            Upload a how-to video or paste a YouTube link. Shops see published guides in
                            Support → Video guides.
                        </p>
                    </div>
                ) : (
                    <table className="w-full min-w-[50rem] text-left text-[13.5px]">
                        <thead>
                            <tr>
                                <th className="px-4 py-2.5">Guide</th>
                                <th className="px-3 py-2.5">Category</th>
                                <th className="px-3 py-2.5">Source</th>
                                <th className="px-3 py-2.5 text-right">Plays</th>
                                <th className="px-3 py-2.5">Status</th>
                                <th className="px-4 py-2.5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {visible.map((g) => {
                                const idx = items.findIndex((x) => x.id === g.id);
                                const busy = busyId === g.id;
                                return (
                                    <tr key={g.id} className="border-b border-[var(--admin-line)] last:border-0">
                                        <td className="px-4 py-3">
                                            <button
                                                type="button"
                                                onClick={() => setPreview(g)}
                                                className="group flex max-w-[26rem] items-center gap-3 text-left"
                                            >
                                                <GuideThumb guide={g} className="w-28 shrink-0" />
                                                <span className="min-w-0">
                                                    <span className="block truncate font-semibold text-[#006c49] group-hover:underline dark:text-[#6ffbbe]">
                                                        {g.title}
                                                    </span>
                                                    <span className="line-clamp-2 text-[12px] text-muted-foreground">
                                                        {g.description || "No description"}
                                                    </span>
                                                </span>
                                            </button>
                                        </td>
                                        <td className="px-3 py-3 text-muted-foreground">{g.category}</td>
                                        <td className="px-3 py-3">
                                            <span className="rounded-full bg-[var(--admin-canvas)] px-2 py-0.5 text-[11.5px] font-medium text-foreground ring-1 ring-inset ring-[var(--admin-line)]">
                                                {SOURCE_LABEL[g.source]}
                                            </span>
                                            {formatDuration(g.durationSeconds) ? (
                                                <span className="ml-2 text-[11.5px] tabular-nums text-muted-foreground">
                                                    {formatDuration(g.durationSeconds)}
                                                </span>
                                            ) : null}
                                        </td>
                                        <td className="px-3 py-3 text-right tabular-nums">{g.viewCount.toLocaleString()}</td>
                                        <td className="px-3 py-3">
                                            <button
                                                type="button"
                                                role="switch"
                                                aria-checked={g.isPublished}
                                                disabled={busy}
                                                onClick={() =>
                                                    void act(g.id, () =>
                                                        call(`/api/platform/tutorials/${g.id}`, "PATCH", { isPublished: !g.isPublished })
                                                    )
                                                }
                                                className="inline-flex items-center gap-2 text-[12.5px]"
                                            >
                                                <span
                                                    className={cn(
                                                        "relative h-5 w-9 rounded-full transition-colors",
                                                        g.isPublished ? "bg-[#006c49] dark:bg-[#57c398]" : "bg-muted-foreground/30"
                                                    )}
                                                >
                                                    <span
                                                        className={cn(
                                                            "absolute top-0.5 size-4 rounded-full bg-white shadow transition-transform",
                                                            g.isPublished ? "translate-x-[1.125rem]" : "translate-x-0.5"
                                                        )}
                                                    />
                                                </span>
                                                <span className={g.isPublished ? "text-foreground" : "text-muted-foreground"}>
                                                    {g.isPublished ? "Published" : "Draft"}
                                                </span>
                                            </button>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center justify-end gap-0.5">
                                                <IconBtn label="Move up" disabled={busy || idx <= 0} onClick={() => void act(g.id, () => call(`/api/platform/tutorials/${g.id}/move`, "POST", { direction: "up" }))}>
                                                    <ArrowUp className="size-4" />
                                                </IconBtn>
                                                <IconBtn label="Move down" disabled={busy || idx >= items.length - 1} onClick={() => void act(g.id, () => call(`/api/platform/tutorials/${g.id}/move`, "POST", { direction: "down" }))}>
                                                    <ArrowDown className="size-4" />
                                                </IconBtn>
                                                <IconBtn label="Preview" onClick={() => setPreview(g)}>
                                                    <Eye className="size-4" />
                                                </IconBtn>
                                                <IconBtn label="Edit" onClick={() => startEdit(g)}>
                                                    <Pencil className="size-4" />
                                                </IconBtn>
                                                <IconBtn
                                                    label="Delete"
                                                    danger
                                                    disabled={busy}
                                                    onClick={() => {
                                                        if (window.confirm(`Delete "${g.title}"? Shops will no longer see it.`)) {
                                                            void act(g.id, () => call(`/api/platform/tutorials/${g.id}`, "DELETE"));
                                                        }
                                                    }}
                                                >
                                                    {busy ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
                                                </IconBtn>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                )}
            </div>

            {draft ? (
                <GuideEditor
                    token={token}
                    draft={draft}
                    categories={categories}
                    onCancel={() => setDraft(null)}
                    onSave={async (d) => {
                        const body = {
                            title: d.title,
                            description: d.description || null,
                            category: d.category,
                            ...(d.mode === "upload" ? { source: "upload" as const } : {}),
                            videoUrl: d.videoUrl,
                            thumbnailUrl: d.thumbnailUrl || null,
                            durationSeconds: d.durationSeconds,
                            isPublished: d.isPublished,
                        };
                        if (d.id) await call(`/api/platform/tutorials/${d.id}`, "PATCH", body);
                        else await call("/api/platform/tutorials", "POST", body);
                        setDraft(null);
                        await load();
                    }}
                />
            ) : null}

            <GuidePlayerDialog guide={preview} onClose={() => setPreview(null)} />
        </div>
    );
}

function IconBtn({
    label,
    onClick,
    disabled,
    danger,
    children,
}: {
    label: string;
    onClick: () => void;
    disabled?: boolean;
    danger?: boolean;
    children: React.ReactNode;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            title={label}
            aria-label={label}
            className={cn(
                "flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-[var(--admin-canvas)] disabled:opacity-30",
                danger ? "hover:text-[#b4372e]" : "hover:text-foreground"
            )}
        >
            {children}
        </button>
    );
}

function GuideEditor({
    token,
    draft: initial,
    categories,
    onCancel,
    onSave,
}: {
    token: string;
    draft: Draft;
    categories: string[];
    onCancel: () => void;
    onSave: (d: Draft) => Promise<void>;
}) {
    const [d, setD] = useState<Draft>(initial);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));
    const headers = { Authorization: `Bearer ${token}` };
    const autoThumb = d.mode === "link" ? ytThumb(d.videoUrl) : null;

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!d.videoUrl) {
            setError(d.mode === "upload" ? "Upload a video first." : "Paste a video link.");
            return;
        }
        setSaving(true);
        setError(null);
        try {
            await onSave(d);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not save");
            setSaving(false);
        }
    };

    const field = "w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground";

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]">
            <form
                onSubmit={submit}
                className="flex max-h-[calc(100dvh-2rem)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border bg-card shadow-2xl"
            >
                <header className="flex items-center justify-between border-b border-[var(--admin-line)] px-5 py-4">
                    <h2 className="text-base font-semibold text-foreground">{d.id ? "Edit guide" : "Add a video guide"}</h2>
                    <button type="button" onClick={onCancel} aria-label="Close" className="flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-[var(--admin-canvas)]">
                        <X className="size-4" />
                    </button>
                </header>

                <div className="admin-guide-editor min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
                    <label className="block space-y-1.5">
                        <span className="text-[13px] font-medium text-foreground">Title</span>
                        <input value={d.title} onChange={(e) => set("title", e.target.value)} required maxLength={160} placeholder="e.g. Making your first sale" className={field} />
                    </label>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <label className="block space-y-1.5">
                            <span className="text-[13px] font-medium text-foreground">Category</span>
                            <select value={d.category} onChange={(e) => set("category", e.target.value)} className={field}>
                                {categories.map((c) => (
                                    <option key={c}>{c}</option>
                                ))}
                            </select>
                        </label>
                        <div className="space-y-1.5">
                            <span className="text-[13px] font-medium text-foreground">Visibility</span>
                            <button
                                type="button"
                                role="switch"
                                aria-checked={d.isPublished}
                                onClick={() => set("isPublished", !d.isPublished)}
                                className="flex h-[38px] w-full items-center justify-between rounded-lg border px-3 text-sm"
                            >
                                <span>{d.isPublished ? "Published. Shops can watch it" : "Draft. Only admins can see it"}</span>
                                <span className={cn("relative h-5 w-9 rounded-full", d.isPublished ? "bg-[#006c49] dark:bg-[#57c398]" : "bg-muted-foreground/30")}>
                                    <span className={cn("absolute top-0.5 size-4 rounded-full bg-white shadow transition-transform", d.isPublished ? "translate-x-[1.125rem]" : "translate-x-0.5")} />
                                </span>
                            </button>
                        </div>
                    </div>

                    <label className="block space-y-1.5">
                        <span className="text-[13px] font-medium text-foreground">Description <span className="font-normal text-muted-foreground">(optional)</span></span>
                        <textarea value={d.description} onChange={(e) => set("description", e.target.value)} rows={3} maxLength={2000} placeholder="What will shop owners learn in this video?" className={field} />
                    </label>

                    <div className="space-y-2">
                        <span className="text-[13px] font-medium text-foreground">Video</span>
                        <div className="inline-flex rounded-lg border p-0.5">
                            {(["upload", "link"] as const).map((m) => (
                                <button
                                    key={m}
                                    type="button"
                                    onClick={() => setD((p) => ({ ...p, mode: m, videoUrl: m === p.mode ? p.videoUrl : "", durationSeconds: m === p.mode ? p.durationSeconds : null }))}
                                    className={cn(
                                        "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-medium",
                                        d.mode === m ? "bg-[#003527] text-white dark:bg-[#6ffbbe] dark:text-[#003527]" : "text-muted-foreground"
                                    )}
                                >
                                    {m === "upload" ? <UploadCloud className="size-4" /> : <Link2 className="size-4" />}
                                    {m === "upload" ? "Upload a video" : "YouTube / Vimeo link"}
                                </button>
                            ))}
                        </div>

                        {d.mode === "upload" ? (
                            d.videoUrl ? (
                                <div className="flex items-center gap-3 rounded-lg border bg-[var(--admin-canvas)] p-3">
                                    <video src={d.videoUrl} className="aspect-video w-40 rounded-md bg-black" muted />
                                    <div className="min-w-0 flex-1 text-[13px]">
                                        <p className="font-medium text-foreground">Video uploaded</p>
                                        <p className="text-muted-foreground">{formatDuration(d.durationSeconds) ?? "Length unknown"}</p>
                                    </div>
                                    <button type="button" onClick={() => setD((p) => ({ ...p, videoUrl: "", durationSeconds: null }))} className="text-[13px] font-medium text-[#b4372e] hover:underline">
                                        Replace
                                    </button>
                                </div>
                            ) : (
                                <UploadDropzone
                                    endpoint="tutorialVideo"
                                    headers={headers}
                                    onClientUploadComplete={(res) => {
                                        const url = res?.[0]?.ufsUrl ?? res?.[0]?.url;
                                        if (!url) return;
                                        set("videoUrl", url);
                                        void probeDuration(url).then((sec) => set("durationSeconds", sec));
                                    }}
                                    onUploadError={(err) => setError(err.message)}
                                    appearance={{
                                        container: "rounded-xl border-2 border-dashed border-[var(--admin-line-strong)] bg-[var(--admin-canvas)] py-6",
                                        button: "bg-[#003527] text-white text-sm ut-uploading:bg-[#1f6b52]",
                                        label: "text-[#006c49] dark:text-[#6ffbbe]",
                                        allowedContent: "text-muted-foreground",
                                    }}
                                    content={{ allowedContent: "MP4, MOV or WebM · up to 512 MB" }}
                                />
                            )
                        ) : (
                            <div className="space-y-2">
                                <input
                                    value={d.videoUrl}
                                    onChange={(e) => set("videoUrl", e.target.value)}
                                    placeholder="https://www.youtube.com/watch?v=…"
                                    inputMode="url"
                                    className={field}
                                />
                                {autoThumb ? (
                                    <div className="flex items-center gap-3 text-[12.5px] text-muted-foreground">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img src={autoThumb} alt="" className="aspect-video w-32 rounded-md object-cover" />
                                        YouTube video found. Its thumbnail is used as the picture.
                                    </div>
                                ) : null}
                            </div>
                        )}
                    </div>

                    {!autoThumb ? (
                        <div className="space-y-2">
                            <span className="text-[13px] font-medium text-foreground">Thumbnail <span className="font-normal text-muted-foreground">(optional)</span></span>
                            <div className="flex items-center gap-3">
                                {d.thumbnailUrl ? (
                                    <>
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img src={d.thumbnailUrl} alt="" className="aspect-video w-32 rounded-md object-cover" />
                                        <button type="button" onClick={() => set("thumbnailUrl", "")} className="text-[13px] font-medium text-[#b4372e] hover:underline">
                                            Remove
                                        </button>
                                    </>
                                ) : (
                                    <UploadButton
                                        endpoint="tutorialThumbnail"
                                        headers={headers}
                                        onClientUploadComplete={(res) => {
                                            const url = res?.[0]?.ufsUrl ?? res?.[0]?.url;
                                            if (url) set("thumbnailUrl", url);
                                        }}
                                        onUploadError={(err) => setError(err.message)}
                                        appearance={{
                                            button: "h-9 rounded-lg border bg-card px-3 text-[13px] font-medium text-foreground",
                                            allowedContent: "text-[11px] text-muted-foreground",
                                        }}
                                        content={{ button: "Upload image", allowedContent: "JPG or PNG · 4 MB" }}
                                    />
                                )}
                            </div>
                        </div>
                    ) : null}

                    {error ? (
                        <p className="rounded-lg bg-destructive/10 px-3 py-2 text-[13px] text-destructive" role="alert">
                            {error}
                        </p>
                    ) : null}
                </div>

                <footer className="flex justify-end gap-2 border-t border-[var(--admin-line)] px-5 py-3">
                    <button type="button" onClick={onCancel} className="h-9 rounded-full px-4 text-[13px] font-medium text-muted-foreground hover:bg-[var(--admin-canvas)]">
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex h-9 items-center gap-2 rounded-full bg-[#003527] px-5 text-[13px] font-semibold text-white disabled:opacity-60 dark:bg-[#6ffbbe] dark:text-[#003527]"
                    >
                        {saving ? <Loader2 className="size-4 animate-spin" /> : null}
                        {d.id ? "Save changes" : "Add guide"}
                    </button>
                </footer>
            </form>
        </div>
    );
}
