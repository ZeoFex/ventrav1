"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, ArrowUpRight, CheckCircle2, ChevronRight, Download, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { authHeaders, formatWhen } from "./catalog-admin-utils";
import type { TabId } from "./catalog-admin-types";
import type { SubscriptionsFilter } from "./catalog-subscriptions-panel";

type Drill = (tab: TabId, filter?: SubscriptionsFilter) => void;

type OverviewData = {
    generatedAt: string;
    counts: Record<string, number>;
    billing: {
        businessesTotal: number;
        plans: Record<string, number>;
        subscriptionStatus: Record<string, number>;
        businessStatus: Record<string, number>;
    };
};

/* ------------------------------------------------------------------ */
/* Report palette: one green ramp + neutral greys. Red only for the    */
/* "past due" state, which always carries its label.                   */
/* ------------------------------------------------------------------ */

const PLAN_ORDER = ["pro", "growth", "shop", "starter"] as const;
const PLAN_LABEL: Record<string, string> = {
    pro: "Pro",
    growth: "Growth",
    shop: "Shop",
    starter: "Starter",
};
/** Ordered plans → one hue, dark (top plan) to light. */
const PLAN_FILL: Record<string, string> = {
    pro: "fill-[#003527] bg-[#003527] dark:fill-[#8ff5c9] dark:bg-[#8ff5c9]",
    growth: "fill-[#1f6b52] bg-[#1f6b52] dark:fill-[#57c398] dark:bg-[#57c398]",
    shop: "fill-[#5f9c86] bg-[#5f9c86] dark:fill-[#3a8a6c] dark:bg-[#3a8a6c]",
    starter: "fill-[#a7c9bb] bg-[#a7c9bb] dark:fill-[#2c5747] dark:bg-[#2c5747]",
};

const SUB_ORDER = ["active", "past_due", "canceled"] as const;
const SUB_FILL: Record<string, string> = {
    active: "bg-[#1f6b52] dark:bg-[#57c398]",
    past_due: "bg-[#b4372e] dark:bg-[#e5675e]",
    canceled: "bg-[#b5b5b5] dark:bg-[#525252]",
};

const ACCOUNT_ORDER = ["active", "suspended", "deactivated"] as const;
const ACCOUNT_FILL: Record<string, string> = {
    active: "fill-[#1f6b52] dark:fill-[#57c398]",
    suspended: "fill-[#6b6b6b] dark:fill-[#a3a3a3]",
    deactivated: "fill-[#b5b5b5] dark:fill-[#525252]",
};

const label = (key: string) =>
    PLAN_LABEL[key] ?? key.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

/** Clean axis ticks: 0 … a 1/2/5 step that covers max, about four steps. */
function niceTicks(max: number) {
    if (max <= 0) return [0, 1];
    const raw = max / 4;
    const mag = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
    const ticks: number[] = [];
    for (let v = 0; v <= max + step * 0.001 || ticks.length < 2; v += step) ticks.push(Math.round(v));
    if (ticks[ticks.length - 1] < max) ticks.push(ticks[ticks.length - 1] + step);
    return ticks;
}

function orderedEntries(items: Record<string, number>, order: readonly string[]) {
    const known = order.filter((k) => k in items).map((k) => [k, items[k] ?? 0] as const);
    const extra = Object.entries(items).filter(([k]) => !order.includes(k));
    return [...known, ...extra];
}

/* ---------------------------- Tooltip ----------------------------- */

type Tip = { x: number; y: number; title: string; value: string } | null;

function useTip() {
    const [tip, setTip] = useState<Tip>(null);
    const bind = (title: string, value: string) => ({
        onMouseMove: (e: React.MouseEvent) => {
            const box = (e.currentTarget as Element).closest("[data-chart]")?.getBoundingClientRect();
            if (!box) return;
            setTip({ x: e.clientX - box.left, y: e.clientY - box.top, title, value });
        },
        onMouseLeave: () => setTip(null),
        onFocus: (e: React.FocusEvent) => {
            const el = e.currentTarget as Element;
            const box = el.closest("[data-chart]")?.getBoundingClientRect();
            const r = el.getBoundingClientRect();
            if (!box) return;
            setTip({ x: r.left - box.left + r.width / 2, y: r.top - box.top, title, value });
        },
        onBlur: () => setTip(null),
        tabIndex: 0,
    });
    const node = tip ? (
        <div
            role="status"
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[calc(100%+10px)] whitespace-nowrap rounded-[4px] border border-[var(--admin-line)] bg-card px-2.5 py-1.5 text-xs shadow-md"
            style={{ left: tip.x, top: tip.y }}
        >
            <p className="text-muted-foreground">{tip.title}</p>
            <p className="font-semibold tabular-nums text-foreground">{tip.value}</p>
        </div>
    ) : null;
    return { bind, node };
}

/* ----------------------------- Tiles ------------------------------ */

function Kpi({
    label: name,
    value,
    sub,
    status,
    onClick,
    goesTo,
}: {
    label: string;
    value: number;
    sub?: string;
    status?: { text: string; bad: boolean };
    onClick: () => void;
    goesTo: string;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            title={`Open ${goesTo}`}
            className="admin-flat group rounded-[4px] border bg-card px-4 py-3.5 text-left transition-colors hover:border-[#1f6b52]/40 hover:bg-[#1f6b52]/[0.025] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#95d3ba] dark:hover:border-[#57c398]/40"
        >
            <p className="flex items-center justify-between gap-2 text-[12px] font-medium text-muted-foreground">
                {name}
                <ArrowUpRight className="size-3.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" aria-hidden />
            </p>
            <p className="mt-1 text-[30px] font-semibold leading-none tracking-tight tabular-nums text-foreground">
                {value.toLocaleString()}
            </p>
            <p className="mt-2 flex min-h-4 items-center gap-1.5 text-[11.5px] text-muted-foreground">
                {status ? (
                    <>
                        {status.bad ? (
                            <AlertTriangle className="size-3.5 text-[#b4372e] dark:text-[#e5675e]" aria-hidden />
                        ) : (
                            <CheckCircle2 className="size-3.5 text-[#1f6b52] dark:text-[#57c398]" aria-hidden />
                        )}
                        <span className="font-medium text-foreground">{status.text}</span>
                    </>
                ) : (
                    sub
                )}
            </p>
        </button>
    );
}

function Visual({
    title,
    subtitle,
    children,
    className,
    onOpen,
}: {
    title: string;
    subtitle?: string;
    children: React.ReactNode;
    className?: string;
    onOpen?: () => void;
}) {
    return (
        <section className={cn("admin-flat flex flex-col rounded-[4px] border bg-card p-4", className)}>
            <header className="mb-3 flex items-start justify-between gap-3">
                <div>
                    <h3 className="text-[13px] font-semibold text-foreground">{title}</h3>
                    {subtitle ? <p className="text-[11.5px] text-muted-foreground">{subtitle}</p> : null}
                </div>
                {onOpen ? (
                    <button
                        type="button"
                        onClick={onOpen}
                        className="inline-flex shrink-0 items-center gap-0.5 rounded px-1.5 py-0.5 text-[11.5px] font-medium text-[#1f6b52] hover:bg-[#1f6b52]/[0.06] dark:text-[#57c398]"
                    >
                        View <ChevronRight className="size-3.5" aria-hidden />
                    </button>
                ) : null}
            </header>
            <div className="flex-1">{children}</div>
        </section>
    );
}

/* ----------------------------- Charts ----------------------------- */

/** Horizontal bars, one row per plan, value at the bar tip. */
function PlanBars({ items, onPick }: { items: Record<string, number>; onPick: (key: string) => void }) {
    const rows = orderedEntries(items, PLAN_ORDER);
    const total = rows.reduce((n, [, v]) => n + v, 0);
    const ticks = niceTicks(Math.max(0, ...rows.map(([, v]) => v)));
    const max = ticks[ticks.length - 1];
    const { bind, node } = useTip();

    return (
        <div data-chart className="relative">
            <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-stretch">
                {rows.map(([key, v]) => (
                    <div key={key} className="contents">
                        <button
                            type="button"
                            onClick={() => onPick(key)}
                            className="flex h-11 items-center pr-3 text-left text-[12.5px] text-foreground hover:text-[#1f6b52] hover:underline dark:hover:text-[#57c398]"
                        >
                            {label(key)}
                        </button>
                        <div className="relative mr-7 flex h-11 items-center">
                            <span
                                className="pointer-events-none absolute inset-y-0 left-0 w-px bg-[var(--admin-line)]"
                                aria-hidden
                            />
                            {ticks.slice(1).map((t) => (
                                <span
                                    key={t}
                                    className="pointer-events-none absolute inset-y-0 w-px bg-[var(--admin-line)]"
                                    style={{ left: `${(t / max) * 100}%` }}
                                    aria-hidden
                                />
                            ))}
                            <span
                                {...bind(`${label(key)} plan · click to open`, `${v} shops · ${total ? Math.round((v / total) * 100) : 0}%`)}
                                role="button"
                                onClick={() => onPick(key)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter" || e.key === " ") {
                                        e.preventDefault();
                                        onPick(key);
                                    }
                                }}
                                className={cn(
                                    "relative h-6 cursor-pointer rounded-r-[4px] outline-none transition-opacity hover:opacity-85 focus-visible:ring-2 focus-visible:ring-[#95d3ba]",
                                    PLAN_FILL[key] ?? "bg-[#a7c9bb]"
                                )}
                                style={{ width: `${Math.max(v > 0 ? 1.5 : 0, (v / max) * 100)}%` }}
                                aria-label={`${label(key)}: ${v} shops`}
                            />
                            <span className="relative ml-2 text-[12px] font-semibold tabular-nums text-foreground">{v}</span>
                        </div>
                    </div>
                ))}
                <div />
                <div className="relative mr-7 mt-1 h-5 text-[11px] tabular-nums text-muted-foreground">
                    {ticks.map((t) => (
                        <span key={t} className="absolute -translate-x-1/2" style={{ left: `${(t / max) * 100}%` }}>
                            {t}
                        </span>
                    ))}
                </div>
            </div>
            {node}
        </div>
    );
}

/** One tall stacked bar for a single whole, with a legend that carries every number. */
function SegmentedWhole({
    items,
    noun,
    onPick,
}: {
    items: Record<string, number>;
    noun: string;
    onPick: (key: string) => void;
}) {
    const rows = orderedEntries(items, SUB_ORDER);
    const total = rows.reduce((n, [, v]) => n + v, 0);
    const { bind, node } = useTip();
    const visible = rows.filter(([, v]) => v > 0);

    return (
        <div data-chart className="relative flex items-stretch gap-6">
            <div className="flex h-44 w-14 shrink-0 flex-col-reverse gap-[2px]">
                {total === 0 ? (
                    <span className="flex-1 rounded-[4px] bg-[var(--admin-canvas)]" />
                ) : (
                    visible.map(([key, v], i) => (
                        <span
                            key={key}
                            {...bind(`${label(key)} · click to open`, `${v} ${noun} · ${Math.round((v / total) * 100)}%`)}
                            role="button"
                            onClick={() => onPick(key)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault();
                                    onPick(key);
                                }
                            }}
                            className={cn(
                                "cursor-pointer outline-none transition-opacity hover:opacity-85 focus-visible:ring-2 focus-visible:ring-[#95d3ba]",
                                SUB_FILL[key] ?? "bg-[#b5b5b5]",
                                i === visible.length - 1 && "rounded-t-[4px]"
                            )}
                            style={{ flexGrow: v, flexBasis: 0 }}
                            aria-label={`${label(key)}: ${v}`}
                        />
                    ))
                )}
            </div>
            <div className="flex min-w-0 flex-1 flex-col justify-between">
                <div>
                    <p className="text-[30px] font-semibold leading-none tabular-nums text-foreground">{total}</p>
                    <p className="mt-1 text-[11.5px] text-muted-foreground">{noun} in total</p>
                </div>
                <ul className="mt-4 space-y-0.5">
                    {rows.map(([key, v]) => (
                        <li key={key}>
                            <button
                                type="button"
                                onClick={() => onPick(key)}
                                className="-mx-1.5 flex w-[calc(100%+0.75rem)] items-center gap-2 rounded px-1.5 py-1 text-[12.5px] transition-colors hover:bg-[var(--admin-canvas)]"
                            >
                            <span className={cn("size-2.5 shrink-0 rounded-[2px]", SUB_FILL[key] ?? "bg-[#b5b5b5]")} />
                            <span className="flex-1 text-left text-foreground">{label(key)}</span>
                            <span className="w-9 text-right tabular-nums text-muted-foreground">
                                {total ? Math.round((v / total) * 100) : 0}%
                            </span>
                            <span className="w-6 text-right font-semibold tabular-nums text-foreground">{v}</span>
                            </button>
                        </li>
                    ))}
                </ul>
            </div>
            {node}
        </div>
    );
}

/** Vertical columns with a y-axis, value on each cap. */
function AccountColumns({ items, onPick }: { items: Record<string, number>; onPick: (key: string) => void }) {
    const rows = orderedEntries(items, ACCOUNT_ORDER);
    const ticks = niceTicks(Math.max(0, ...rows.map(([, v]) => v)));
    const max = ticks[ticks.length - 1];
    const { bind, node } = useTip();
    const H = 150;
    const W = 300;
    const left = 26;
    const band = (W - left) / Math.max(1, rows.length);
    const barW = Math.min(36, band * 0.5);

    return (
        <div data-chart className="relative">
            <svg viewBox={`0 0 ${W} ${H + 40}`} className="h-auto w-full overflow-visible" role="img" aria-label="Shops by account status">
                {ticks.map((t) => {
                    const y = 10 + H - (t / max) * H;
                    return (
                        <g key={t}>
                            <line x1={left} x2={W} y1={y} y2={y} className="stroke-[var(--admin-line)]" strokeWidth={1} />
                            <text x={left - 6} y={y + 3.5} textAnchor="end" className="fill-muted-foreground text-[10px] tabular-nums">
                                {t}
                            </text>
                        </g>
                    );
                })}
                {rows.map(([key, v], i) => {
                    const h = (v / max) * H;
                    const x = left + band * i + (band - barW) / 2;
                    const y = 10 + H - h;
                    const r = Math.min(4, h / 2);
                    return (
                        <g key={key}>
                            {v > 0 ? (
                                <path
                                    {...bind(`${label(key)} · click to open`, `${v} shops`)}
                                    role="button"
                                    onClick={() => onPick(key)}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter" || e.key === " ") {
                                            e.preventDefault();
                                            onPick(key);
                                        }
                                    }}
                                    d={`M${x},${10 + H} V${y + r} Q${x},${y} ${x + r},${y} H${x + barW - r} Q${x + barW},${y} ${x + barW},${y + r} V${10 + H} Z`}
                                    className={cn(
                                        "cursor-pointer outline-none transition-opacity hover:opacity-85",
                                        ACCOUNT_FILL[key] ?? "fill-[#b5b5b5]"
                                    )}
                                    aria-label={`${label(key)}: ${v}`}
                                />
                            ) : null}
                            <text x={x + barW / 2} y={y - 6} textAnchor="middle" className="fill-foreground text-[11px] font-semibold tabular-nums">
                                {v}
                            </text>
                            <text
                                x={x + barW / 2}
                                y={10 + H + 18}
                                textAnchor="middle"
                                className="cursor-pointer fill-muted-foreground text-[11px] hover:fill-foreground"
                                onClick={() => onPick(key)}
                            >
                                {label(key)}
                            </text>
                        </g>
                    );
                })}
            </svg>
            {node}
        </div>
    );
}

export function CatalogOverviewPanel({ token, onDrill }: { token: string; onDrill: Drill }) {
    const [data, setData] = useState<OverviewData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await fetch("/api/platform/overview", {
                headers: authHeaders(token),
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error ?? `HTTP ${res.status}`);
            setData(json as OverviewData);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load overview");
        } finally {
            setLoading(false);
        }
    }, [token]);

    useEffect(() => {
        void load();
    }, [load]);

    // Snapshot for records or a spreadsheet: this overview plus every row count from /api/platform/stats.
    const [exporting, setExporting] = useState(false);
    const exportSnapshot = useCallback(async () => {
        setExporting(true);
        try {
            const statsRes = await fetch("/api/platform/stats", { headers: authHeaders(token) });
            const stats = statsRes.ok ? await statsRes.json() : null;
            const snapshot = { exportedAt: new Date().toISOString(), overview: data, stats };
            const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `ventrapos-platform-${new Date().toISOString().slice(0, 10)}.json`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
        } finally {
            setExporting(false);
        }
    }, [token, data]);

    if (loading) {
        return (
            <div className="admin-flat flex items-center justify-center gap-2 rounded-[4px] border bg-card py-20 text-sm text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin" />
                Loading platform overview…
            </div>
        );
    }

    if (error || !data) {
        return (
            <p className="rounded-[4px] border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                {error ?? "No data"}
            </p>
        );
    }

    const c = data.counts;
    const pastDue = data.billing.subscriptionStatus.past_due ?? 0;
    const suspended = data.billing.businessStatus.suspended ?? 0;

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                <h2 className="text-[15px] font-semibold text-foreground">Platform overview</h2>
                <div className="flex flex-wrap items-center gap-3">
                <button
                    type="button"
                    onClick={() => void exportSnapshot()}
                    disabled={exporting}
                    className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1 text-[12px] font-medium text-foreground hover:bg-muted disabled:opacity-60"
                    title="Download every platform count and billing number as a JSON file"
                >
                    <Download className="size-3.5" aria-hidden />
                    {exporting ? "Exporting…" : "Export JSON"}
                </button>
                <p className="flex items-center gap-2 text-[11.5px] text-muted-foreground" role="status">
                    <span className="relative flex size-2" aria-hidden>
                        <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500/50 motion-reduce:animate-none" />
                        <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
                    </span>
                    <span>
                        <span className="font-medium text-foreground">Live</span> · data as of{" "}
                        {formatWhen(data.generatedAt)}
                    </span>
                </p>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
                <Kpi label="Registered shops" value={c.businesses ?? 0} sub={`${c.branches ?? 0} branches`} goesTo="All shops" onClick={() => onDrill("shops")} />
                <Kpi label="Products" value={c.products ?? 0} sub={`${c.categories ?? 0} categories`} goesTo="Master products" onClick={() => onDrill("products")} />
                <Kpi label="Completed sales" value={c.sales ?? 0} sub="All shops, all time" goesTo="All shops" onClick={() => onDrill("shops")} />
                <Kpi label="Team members" value={c.users ?? 0} sub="Across all shops" goesTo="All shops" onClick={() => onDrill("shops")} />
                <Kpi
                    label="Past due billing"
                    value={pastDue}
                    status={pastDue > 0 ? { text: "Needs attention", bad: true } : { text: "All paid up", bad: false }}
                    goesTo="past-due subscriptions"
                    onClick={() => onDrill("subscriptions", { subscription: "past_due" })}
                />
                <Kpi
                    label="Suspended accounts"
                    value={suspended}
                    status={suspended > 0 ? { text: "Review accounts", bad: true } : { text: "None suspended", bad: false }}
                    goesTo="suspended accounts"
                    onClick={() => onDrill("subscriptions", { status: "suspended" })}
                />
            </div>

            <div className="grid gap-3 lg:grid-cols-12">
                <Visual
                    title="Shops by plan"
                    subtitle="Click a bar to see those shops"
                    className="lg:col-span-5"
                    onOpen={() => onDrill("subscriptions")}
                >
                    <PlanBars items={data.billing.plans} onPick={(plan) => onDrill("subscriptions", { plan })} />
                </Visual>
                <Visual
                    title="Subscription health"
                    subtitle="Billing status of every shop"
                    className="lg:col-span-4"
                    onOpen={() => onDrill("subscriptions")}
                >
                    <SegmentedWhole
                        items={data.billing.subscriptionStatus}
                        noun="shops"
                        onPick={(subscription) => onDrill("subscriptions", { subscription })}
                    />
                </Visual>
                <Visual
                    title="Account status"
                    subtitle="Shops by account state"
                    className="lg:col-span-3"
                    onOpen={() => onDrill("subscriptions")}
                >
                    <AccountColumns
                        items={data.billing.businessStatus}
                        onPick={(status) => onDrill("subscriptions", { status })}
                    />
                </Visual>
            </div>

            <p className="text-[11px] text-muted-foreground">
                Active promotions: <span className="font-semibold tabular-nums text-foreground">{c.discounts ?? 0}</span> POS
                discount rules across shops
            </p>
        </div>
    );
}
