"use client";

import type { ReactNode } from "react";
import { ChevronLeft, Menu, ShieldCheck, X } from "lucide-react";
import {
    FeaturesIcon,
    FinanceIcon,
    HomepageIcon,
    InventoryIcon,
    MarketingIcon,
    ReportsIcon,
    ShopIcon,
} from "@/app/components/landing/module-gateway-icons";
import { NAVIGATOR_PICTOGRAMS, OrderChatsIcon } from "@/app/components/landing/navigator-pictograms";
import { cn } from "@/lib/utils";
import { TABS, type TabId } from "./catalog-admin-types";
import { BrandMark } from "@/app/components/brand-mark";
import { ZuriAvatar } from "./catalog-admin-zuri";

/** Full-colour module pictograms, the same family as the shop dashboard sidebar. */
const TAB_PICTOGRAMS: Record<TabId, (props: { className?: string }) => ReactNode> = {
    overview: HomepageIcon,
    shops: ShopIcon,
    referrers: MarketingIcon,
    subscriptions: FinanceIcon,
    reviews: FeaturesIcon,
    activity: NAVIGATOR_PICTOGRAMS.receipts,
    chats: OrderChatsIcon,
    guides: ReportsIcon,
    catalog: InventoryIcon,
    products: NAVIGATOR_PICTOGRAMS.products,
    "shop-types": NAVIGATOR_PICTOGRAMS.tags,
    categories: NAVIGATOR_PICTOGRAMS.categories,
    "sync-logs": NAVIGATOR_PICTOGRAMS.schedules,
};

type Props = {
    tab: TabId;
    onTabChange: (tab: TabId) => void;
    onOpenZuri: () => void;
    mobileOpen: boolean;
    onMobileOpenChange: (open: boolean) => void;
    collapsed: boolean;
    onCollapsedChange: (collapsed: boolean) => void;
};

function Brand({ onNavigate, compact = false }: { onNavigate?: () => void; compact?: boolean }) {
    return (
        <button
            type="button"
            onClick={onNavigate}
            className={cn(
                "flex w-full min-w-0 items-center gap-3 py-1 text-left transition-opacity hover:opacity-90",
                compact ? "justify-center px-0" : "px-1"
            )}
            title={compact ? "VentraPOS Platform Admin" : undefined}
        >
            <BrandMark size={36} />
            <div className={cn("min-w-0", compact && "hidden")}>
                <p className="truncate font-[family-name:var(--font-display)] text-[17px] font-bold tracking-tight text-foreground">
                    VentraPOS
                </p>
                <p className="flex items-center gap-1.5 truncate text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#006c49] dark:text-[#6ffbbe]">
                    <ShieldCheck className="size-3" aria-hidden />
                    Platform Admin
                </p>
            </div>
        </button>
    );
}

function NavContent({
    tab,
    onTabChange,
    onOpenZuri,
    onNavigate,
    showBrand = true,
    collapsed = false,
}: Omit<Props, "mobileOpen" | "onMobileOpenChange" | "collapsed" | "onCollapsedChange"> & {
    onNavigate?: () => void;
    showBrand?: boolean;
    collapsed?: boolean;
}) {
    const groups = ["Platform", "Catalog"] as const;

    return (
        <div className="flex h-full min-h-0 flex-col">
            {showBrand ? (
                <div className={cn("shrink-0 border-b border-border py-5 dark:border-white/[0.06]", collapsed ? "px-2" : "px-4")}>
                    <Brand onNavigate={onNavigate} compact={collapsed} />
                </div>
            ) : null}

            <div className="admin-sidebar-scroll min-h-0 flex-1 overflow-y-auto px-3 py-4">
                <nav className="flex flex-col gap-5" aria-label="Platform admin">
                    {groups.map((group) => (
                        <div key={group}>
                            {collapsed ? (
                                <span className="mx-auto mb-2 block h-px w-6 bg-border" aria-hidden />
                            ) : (
                                <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                                    {group}
                                </p>
                            )}
                            <ul className="flex flex-col gap-0.5">
                                {TABS.filter((t) => t.group === group).map((t) => {
                                    const Icon = TAB_PICTOGRAMS[t.id];
                                    const active = tab === t.id;
                                    return (
                                        <li key={t.id}>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    onTabChange(t.id);
                                                    onNavigate?.();
                                                }}
                                                className={cn(
                                                    "group relative flex w-full min-h-[2.75rem] items-center gap-3 rounded-xl py-1.5 text-left text-[14px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#95d3ba]/50",
                                                    collapsed ? "justify-center px-0" : "px-3",
                                                    active
                                                        ? "bg-[#003527]/10 text-[#006c49] dark:bg-[#6ffbbe]/10 dark:text-[#6ffbbe]"
                                                        : "text-muted-foreground hover:bg-surface-elevated hover:text-foreground dark:hover:bg-[#1a1a1a]"
                                                )}
                                                aria-current={active ? "page" : undefined}
                                                title={collapsed ? t.label : undefined}
                                                aria-label={collapsed ? t.label : undefined}
                                            >
                                                {active ? (
                                                    <span
                                                        className="absolute inset-y-2.5 left-0 w-[3px] rounded-r-full bg-[#006c49] dark:bg-[#6ffbbe]"
                                                        aria-hidden
                                                    />
                                                ) : null}
                                                <span className="flex size-9 shrink-0 items-center justify-center" aria-hidden>
                                                    <Icon className="size-9" />
                                                </span>
                                                {collapsed ? null : <span className="truncate">{t.label}</span>}
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    ))}
                </nav>
            </div>

            <div className={cn("shrink-0 border-t border-border py-3 dark:border-white/[0.06]", collapsed ? "px-2" : "px-3")}>
                <button
                    type="button"
                    onClick={() => {
                        onNavigate?.();
                        onOpenZuri();
                    }}
                    title={collapsed ? "Ask Zuri" : undefined}
                    aria-label={collapsed ? "Ask Zuri" : undefined}
                    className={cn(
                        "flex w-full items-center gap-2.5 rounded-xl py-1.5 text-left transition-colors hover:bg-surface-elevated dark:hover:bg-[#1a1a1a]",
                        collapsed ? "justify-center px-0" : "px-2"
                    )}
                >
                    <ZuriAvatar size={34} />
                    <span className={cn("min-w-0", collapsed && "hidden")}>
                        <span className="block text-[14px] font-semibold text-foreground">Zuri</span>
                        <span className="block truncate text-[11.5px] text-muted-foreground">
                            Ask about the platform
                        </span>
                    </span>
                </button>

            </div>
        </div>
    );
}

const SIDEBAR_SURFACE =
    "admin-sidebar border-r border-border bg-surface-card dark:border-white/[0.08] dark:bg-[#0a0a0a]";

export function CatalogAdminSidebar(props: Props) {
    const { mobileOpen, onMobileOpenChange, collapsed, onCollapsedChange } = props;

    return (
        <>
            {/* Desktop sidebar */}
            <aside
                className={cn(
                    "fixed inset-y-0 left-0 z-30 hidden flex-col motion-safe:transition-[width] motion-safe:duration-300 motion-safe:ease-in-out lg:flex",
                    collapsed ? "w-[5rem]" : "w-[17.5rem]",
                    SIDEBAR_SURFACE
                )}
                aria-label="Admin navigation"
            >
                <div className="flex h-full min-h-0 flex-col">
                    <NavContent {...props} collapsed={collapsed} />
                </div>
                <button
                    type="button"
                    onClick={() => onCollapsedChange(!collapsed)}
                    aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                    title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                    className="absolute -right-3.5 top-[4.6rem] z-10 flex size-7 items-center justify-center rounded-full border border-border bg-surface-card text-muted-foreground shadow-sm transition-colors hover:border-[#006c49]/40 hover:text-[#006c49] dark:border-white/[0.12] dark:bg-[#141414] dark:hover:text-[#6ffbbe]"
                >
                    <ChevronLeft className={cn("size-4 transition-transform duration-300", collapsed && "rotate-180")} />
                </button>
            </aside>

            {/* Mobile overlay */}
            {mobileOpen ? (
                <button
                    type="button"
                    className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] lg:hidden"
                    aria-label="Close menu"
                    onClick={() => onMobileOpenChange(false)}
                />
            ) : null}

            {/* Mobile drawer */}
            <aside
                className={cn(
                    "fixed inset-y-0 left-0 z-50 flex w-[min(100%-2.5rem,18rem)] flex-col shadow-[4px_0_24px_-8px_rgba(0,0,0,0.15)] motion-safe:transition-transform motion-safe:duration-200 lg:hidden",
                    SIDEBAR_SURFACE,
                    mobileOpen ? "translate-x-0" : "pointer-events-none -translate-x-full"
                )}
                aria-hidden={!mobileOpen}
            >
                <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3 dark:border-white/[0.06]">
                    <Brand onNavigate={() => onMobileOpenChange(false)} />
                    <button
                        type="button"
                        onClick={() => onMobileOpenChange(false)}
                        className="flex size-10 shrink-0 items-center justify-center rounded-xl text-muted-foreground hover:bg-surface-elevated dark:hover:bg-[#1a1a1a]"
                        aria-label="Close menu"
                    >
                        <X className="size-5" />
                    </button>
                </div>
                <div className="flex min-h-0 flex-1 flex-col">
                    <NavContent
                        {...props}
                        showBrand={false}
                        onNavigate={() => onMobileOpenChange(false)}
                    />
                </div>
            </aside>
        </>
    );
}

export function CatalogAdminMobileMenuButton({
    onClick,
}: {
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-card text-muted-foreground shadow-sm transition-colors hover:border-[#006c49]/30 hover:text-[#006c49] dark:border-white/[0.08] dark:bg-white/[0.02] dark:hover:border-[#6ffbbe]/30 dark:hover:text-[#6ffbbe] lg:hidden"
            aria-label="Open menu"
        >
            <Menu className="size-5" />
        </button>
    );
}

export const TAB_META: Record<TabId, { title: string; description: string }> = {
    overview: {
        title: "Overview",
        description: "Platform health, tenant counts, and billing snapshot.",
    },
    shops: {
        title: "All Shops",
        description: "Browse tenants, products, subscriptions, and shop insights.",
    },
    referrers: {
        title: "Referrers",
        description: "People who bring shop owners onto VentraPOS, and the shops they brought.",
    },
    subscriptions: {
        title: "Subscriptions",
        description: "Monitor plans, renewal dates, and past-due accounts.",
    },
    reviews: {
        title: "Reviews",
        description: "View and remove customer reviews shown on the public site.",
    },
    activity: {
        title: "Activity logs",
        description: "Named audit trail of every admin action on the platform.",
    },
    guides: {
        title: "Video guides",
        description: "Upload how-to videos or link YouTube tutorials. Published guides appear for every shop under Support → Video guides.",
    },
    chats: {
        title: "Order chats",
        description: "Every conversation between shops and their online customers, grouped by shop and order — a read-only record for resolving disputes.",
    },
    catalog: {
        title: "Product Catalog",
        description: "Hierarchical view of master catalog by shop type.",
    },
    products: {
        title: "Master Products",
        description: "Search and review synced products across all shops.",
    },
    "shop-types": {
        title: "Shop Types",
        description: "Product counts grouped by business category.",
    },
    categories: {
        title: "Categories",
        description: "Master catalog categories per shop type.",
    },
    "sync-logs": {
        title: "Catalog sync",
        description: "Named history of catalog create, update, and shop sync events.",
    },
};
