"use client";

import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import {
    ChevronDown,
    ChevronRight,
    Loader2,
    RefreshCw,
    Search,
    CloudDownload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
    CatalogProductMeta,
    CatalogProductThumb,
} from "./catalog-product-display";
import { CatalogShopsPanel } from "./catalog-shops-panel";
import { CatalogReferrersPanel } from "./catalog-referrers-panel";
import { CatalogOverviewPanel } from "./catalog-overview-panel";
import {
    CatalogSubscriptionsPanel,
    type SubscriptionsFilter,
} from "./catalog-subscriptions-panel";
import { CatalogReviewsPanel } from "./catalog-reviews-panel";
import { CatalogActivityPanel } from "./catalog-activity-panel";
import { CatalogShopChatsPanel } from "./catalog-shop-chats-panel";
import { CatalogGuidesPanel } from "./catalog-guides-panel";
import { CatalogAdminAuth } from "./catalog-admin-auth";
import { CatalogAdminTeamModal } from "./catalog-admin-team-modal";
import { CatalogAdminAccountModal } from "./catalog-admin-account-modal";
import { CatalogAdminNotifications } from "./catalog-admin-notifications";
import { CatalogAdminUserMenu } from "./catalog-admin-user-menu";
import { CatalogAdminZuri } from "./catalog-admin-zuri";
import {
    CatalogAdminShell,
} from "./catalog-admin-shell";
import { formatWhen, readAdminToken, writeAdminToken } from "./catalog-admin-utils";
import { catalogSyncActionLabel } from "@/server/platform/platform-activity-labels";
import {
    CatalogPagination,
    MASTER_PRODUCT_PAGE_SIZE,
    pageOffset,
} from "./catalog-pagination";
import {
    isTabId,
    shopTypeIcon,
    type HierarchyNode,
    type MasterCategory,
    type MasterProduct,
    type ShopTypeRow,
    type SyncLog,
    type TabId,
} from "./catalog-admin-types";

function authHeaders(token: string) {
    return { Authorization: `Bearer ${token}` };
}

const CATALOG_TABS = new Set<TabId>(["catalog", "products", "shop-types", "categories", "sync-logs"]);

export function CatalogAdminClient() {
    const [token, setToken] = useState<string | null>(null);
    const [authReady, setAuthReady] = useState(false);
    const [tab, setTabState] = useState<TabId>("overview");
    /** Bumped by the header Refresh button so self-loading panels fetch again. */
    const [reloadKey, setReloadKey] = useState(0);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [shopTypes, setShopTypes] = useState<ShopTypeRow[]>([]);
    const [hierarchy, setHierarchy] = useState<HierarchyNode[]>([]);
    const [categories, setCategories] = useState<MasterCategory[]>([]);
    const [products, setProducts] = useState<MasterProduct[]>([]);
    const [productTotal, setProductTotal] = useState(0);
    const [syncLogs, setSyncLogs] = useState<SyncLog[]>([]);
    const [syncTotal, setSyncTotal] = useState(0);

    // Draft values follow the inputs; the applied ones drive fetching, so typing doesn't refetch.
    const [search, setSearch] = useState("");
    const [shopTypeFilter, setShopTypeFilter] = useState("");
    const [sort, setSort] = useState<"name" | "updated">("name");
    const [applied, setApplied] = useState({
        search: "",
        shopType: "",
        sort: "name" as "name" | "updated",
    });
    const [productPage, setProductPage] = useState(0);
    const [expanded, setExpanded] = useState<Record<string, boolean>>({});
    const [backfillBusy, setBackfillBusy] = useState(false);
    const [teamOpen, setTeamOpen] = useState(false);
    const [accountOpen, setAccountOpen] = useState(false);
    const [focusBusinessId, setFocusBusinessId] = useState<string | null>(null);
    const [subsFilter, setSubsFilter] = useState<SubscriptionsFilter | null>(null);
    const [zuriOpen, setZuriOpen] = useState(false);
    const [mobileNavOpen, setMobileNavOpen] = useState(false);

    const authenticated = !!token;

    useEffect(() => {
        setToken(readAdminToken());
        setAuthReady(true);
        const params = new URLSearchParams(window.location.search);
        const fromUrl = params.get("tab");
        if (isTabId(fromUrl)) setTabState(fromUrl);
        const shopFromUrl = params.get("shop");
        if (shopFromUrl) {
            setTabState("shops");
            setFocusBusinessId(shopFromUrl);
        }
    }, []);

    // Keep the tab in the URL so refresh, links and the browser Back button land on the same tab.
    const setTab = useCallback((next: TabId) => {
        setTabState(next);
        const url = new URL(window.location.href);
        if (url.searchParams.get("tab") === next && !url.searchParams.has("shop")) return;
        url.searchParams.set("tab", next);
        url.searchParams.delete("shop");
        window.history.pushState({ adminTab: next }, "", url);
    }, []);

    useEffect(() => {
        const onPop = () => {
            const params = new URLSearchParams(window.location.search);
            const fromUrl = params.get("tab");
            setTabState(isTabId(fromUrl) ? fromUrl : "overview");
            if (!params.get("shop")) setFocusBusinessId(null);
        };
        window.addEventListener("popstate", onPop);
        return () => window.removeEventListener("popstate", onPop);
    }, []);

    useEffect(() => {
        window.scrollTo({ top: 0 });
    }, [tab]);

    const handleAuthenticated = (next: string) => {
        writeAdminToken(next);
        setToken(next);
    };

    const handleSignOut = () => {
        writeAdminToken(null);
        setToken(null);
    };

    const apiGet = useCallback(
        async <T,>(path: string): Promise<T> => {
            if (!token) throw new Error("Not authenticated");
            const res = await fetch(path, { headers: authHeaders(token) });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
            return data as T;
        },
        [token]
    );

    const loadShopTypes = useCallback(async () => {
        const data = await apiGet<{ items: ShopTypeRow[] }>(
            "/api/platform/master-catalog/shop-types"
        );
        setShopTypes(data.items);
    }, [apiGet]);

    const loadHierarchy = useCallback(async () => {
        const params = new URLSearchParams();
        if (applied.search.trim()) params.set("q", applied.search.trim());
        if (applied.shopType) params.set("shopType", applied.shopType);
        const data = await apiGet<{ hierarchy: HierarchyNode[] }>(
            `/api/platform/master-catalog/hierarchy?${params}`
        );
        setHierarchy(data.hierarchy);
    }, [apiGet, applied]);

    const loadCategories = useCallback(async () => {
        const params = applied.shopType
            ? `?shopType=${encodeURIComponent(applied.shopType)}`
            : "";
        const data = await apiGet<{ items: MasterCategory[] }>(
            `/api/platform/master-catalog/categories${params}`
        );
        setCategories(data.items);
    }, [apiGet, applied]);

    const loadProducts = useCallback(async () => {
        const params = new URLSearchParams({
            limit: String(MASTER_PRODUCT_PAGE_SIZE),
            offset: String(pageOffset(productPage, MASTER_PRODUCT_PAGE_SIZE)),
            sort: applied.sort === "updated" ? "updated" : "name",
            order: "asc",
        });
        if (applied.search.trim()) params.set("q", applied.search.trim());
        if (applied.shopType) params.set("shopType", applied.shopType);
        const data = await apiGet<{ items: MasterProduct[]; total: number }>(
            `/api/platform/master-catalog/products?${params}`
        );
        setProducts(data.items);
        setProductTotal(data.total);
        const maxPage = Math.max(
            0,
            Math.ceil(data.total / MASTER_PRODUCT_PAGE_SIZE) - 1
        );
        if (productPage > maxPage) setProductPage(maxPage);
    }, [apiGet, applied, productPage]);

    const loadSyncLogs = useCallback(async () => {
        const data = await apiGet<{ items: SyncLog[]; total: number }>(
            "/api/platform/master-catalog/sync-logs?limit=100&offset=0"
        );
        setSyncLogs(data.items);
        setSyncTotal(data.total);
    }, [apiGet]);

    const refresh = useCallback(async () => {
        if (!token) return;
        setLoading(true);
        setError(null);
        try {
            if (tab === "shop-types") await loadShopTypes();
            else if (tab === "catalog") await loadHierarchy();
            else if (tab === "categories") await loadCategories();
            else if (tab === "products") await loadProducts();
            else if (tab === "sync-logs") await loadSyncLogs();
            // "shops" tab is self-contained in CatalogShopsPanel
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load data");
        } finally {
            setLoading(false);
        }
    }, [
        token,
        tab,
        loadShopTypes,
        loadHierarchy,
        loadCategories,
        loadProducts,
        loadSyncLogs,
    ]);

    useEffect(() => {
        if (!token) return;
        void loadShopTypes().catch(() => undefined);
    }, [token, loadShopTypes]);

    useEffect(() => {
        void refresh();
    }, [refresh]);


    const runBackfill = async () => {
        if (!token) return;
        setBackfillBusy(true);
        setError(null);
        try {
            const res = await fetch("/api/platform/master-catalog/sync/backfill", {
                method: "POST",
                headers: {
                    ...authHeaders(token),
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ batchSize: 500 }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
            await loadShopTypes();
            await refresh();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Backfill failed");
        } finally {
            setBackfillBusy(false);
        }
    };

    const applyFilters = () => {
        setProductPage(0);
        setApplied({ search, shopType: shopTypeFilter, sort });
    };

    const refreshAll = () => {
        setReloadKey((k) => k + 1);
        void refresh();
    };

    const toggleExpanded = (key: string) => {
        setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    /** Tabs that use the shared catalog search bar and loader above. */
    const isCatalogTab = CATALOG_TABS.has(tab);

    const shopTypeOptions = useMemo(
        () => shopTypes.map((s) => ({ value: s.id, label: s.label })),
        [shopTypes]
    );

    if (!authReady) {
        return (
            <div className="flex min-h-dvh items-center justify-center bg-background text-sm text-muted-foreground">
                Loading admin…
            </div>
        );
    }

    if (!authenticated) {
        return <CatalogAdminAuth onAuthenticated={handleAuthenticated} />;
    }

    return (
        <CatalogAdminShell
            tab={tab}
            onTabChange={(nextTab) => {
                setSubsFilter(null);
                setFocusBusinessId(null);
                // Clicking the tab you're already on starts it fresh (e.g. back to the shop list).
                if (nextTab === tab) setReloadKey((k) => k + 1);
                setTab(nextTab);
            }}
            onOpenZuri={() => setZuriOpen(true)}
            mobileOpen={mobileNavOpen}
            onMobileOpenChange={setMobileNavOpen}
            headerActions={
                <>
                    <button
                        type="button"
                        onClick={refreshAll}
                        disabled={loading || backfillBusy}
                        title="Refresh"
                        aria-label="Refresh"
                        className="flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-[var(--admin-canvas)] hover:text-foreground disabled:opacity-50"
                    >
                        <RefreshCw className={cn("size-[18px]", loading && "animate-spin")} />
                    </button>
                    <CatalogAdminNotifications
                        token={token}
                        onNavigate={({ tab: nextTab, businessId }) => {
                            setTab(nextTab);
                            setFocusBusinessId(businessId ?? null);
                            setMobileNavOpen(false);
                        }}
                    />
                    <button
                        type="button"
                        onClick={() => void runBackfill()}
                        disabled={backfillBusy || loading}
                        className="ml-1 inline-flex h-9 items-center gap-2 rounded-full bg-[#003527] px-4 text-[13px] font-semibold text-white shadow-[0_6px_16px_-8px_rgba(0,53,39,0.6)] transition-[filter,opacity] hover:brightness-110 disabled:opacity-60 dark:bg-[#6ffbbe] dark:text-[#003527]"
                    >
                        {backfillBusy ? (
                            <Loader2 className="size-4 animate-spin" />
                        ) : (
                            <CloudDownload className="size-4" />
                        )}
                        <span className="hidden sm:inline">{backfillBusy ? "Syncing…" : "Sync shops"}</span>
                    </button>
                    <span className="mx-1.5 hidden h-6 w-px bg-[var(--admin-line)] sm:block" aria-hidden />
                    <CatalogAdminUserMenu
                        token={token}
                        onAccount={() => setAccountOpen(true)}
                        onAdmins={() => setTeamOpen(true)}
                        onSignOut={handleSignOut}
                    />
                </>
            }
        >
            <div className="mx-auto max-w-7xl space-y-4">
                    {isCatalogTab ? (
                    <div className="rounded-2xl border border-[#bfc9c3]/20 bg-surface-card p-4 shadow-sm dark:border-white/[0.08] dark:bg-[#141414]">
                        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
                            <label className="grid flex-1 gap-1.5 text-sm">
                                <span className="font-medium text-foreground">Search</span>
                                <div className="relative">
                                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                    <input
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter") applyFilters();
                                        }}
                                        placeholder="Product, shop name, barcode, SKU…"
                                        className="w-full rounded-lg border border-input bg-background py-2.5 pl-9 pr-3 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                    />
                                </div>
                            </label>
                            <label className="grid gap-1.5 text-sm lg:w-48">
                                <span className="font-medium text-foreground">Shop type</span>
                                <select
                                    value={shopTypeFilter}
                                    onChange={(e) => setShopTypeFilter(e.target.value)}
                                    className="rounded-lg border border-input bg-background px-3 py-2.5 text-foreground"
                                >
                                    <option value="">All types</option>
                                    {shopTypeOptions.map((o) => (
                                        <option key={o.value} value={o.value}>
                                            {o.label}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            {tab === "products" ? (
                                <label className="grid gap-1.5 text-sm lg:w-40">
                                    <span className="font-medium text-foreground">Sort</span>
                                    <select
                                        value={sort}
                                        onChange={(e) =>
                                            setSort(e.target.value as "name" | "updated")
                                        }
                                        className="rounded-lg border border-input bg-background px-3 py-2.5 text-foreground"
                                    >
                                        <option value="name">Name</option>
                                        <option value="updated">Last updated</option>
                                    </select>
                                </label>
                            ) : null}
                            <Button type="button" onClick={applyFilters} disabled={loading}>
                                Apply filters
                            </Button>
                        </div>
                    </div>
                    ) : null}

                    {error &&
                    isCatalogTab ? (
                        <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
                            {error}
                        </p>
                    ) : null}

                    {loading &&
                    isCatalogTab ? (
                        <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#bfc9c3]/20 bg-surface-card py-16 text-sm text-muted-foreground dark:border-white/[0.08] dark:bg-[#141414]">
                            <Loader2 className="h-5 w-5 animate-spin" />
                            Loading catalog…
                        </div>
                    ) : null}

                    <Fragment key={`${tab}-${reloadKey}-${JSON.stringify(subsFilter)}`}>
                    {tab === "overview" && token ? (
                        <CatalogOverviewPanel
                            token={token}
                            onDrill={(nextTab, filter) => {
                                setSubsFilter(filter ?? null);
                                setFocusBusinessId(null);
                                setTab(nextTab);
                            }}
                        />
                    ) : null}

                    {tab === "subscriptions" && token ? (
                        <CatalogSubscriptionsPanel token={token} initialFilter={subsFilter} />
                    ) : null}

                    {tab === "reviews" && token ? (
                        <CatalogReviewsPanel token={token} />
                    ) : null}

                    {tab === "activity" && token ? (
                        <CatalogActivityPanel token={token} />
                    ) : null}

                    {tab === "shops" && token ? (
                        <CatalogShopsPanel
                            token={token}
                            focusBusinessId={focusBusinessId}
                        />
                    ) : null}

                    {tab === "referrers" && token ? (
                        <CatalogReferrersPanel
                            token={token}
                            onOpenShop={(businessId) => {
                                setFocusBusinessId(businessId);
                                setTab("shops");
                            }}
                        />
                    ) : null}

                    </Fragment>

                    {tab === "guides" && token ? (
                        <CatalogGuidesPanel token={token} reloadKey={reloadKey} />
                    ) : null}

                    {tab === "chats" && token ? (
                        <CatalogShopChatsPanel token={token} reloadKey={reloadKey} />
                    ) : null}

                    {!loading && tab === "shop-types" ? (
                        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                            {shopTypes.map((st) => {
                                const Icon = shopTypeIcon(st.id);
                                return (
                                    <div
                                        key={st.id}
                                        className="rounded-xl border border-[#bfc9c3]/20 bg-surface-card p-5 transition hover:border-[#006c49]/25 hover:shadow-md dark:border-white/[0.08] dark:bg-[#141414] dark:hover:border-[#6ffbbe]/25"
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#e6f4ee] text-[#006c49] ring-1 ring-inset ring-[#006c49]/10 dark:bg-[#6ffbbe]/10 dark:text-[#6ffbbe]">
                                                <Icon className="h-5 w-5" />
                                            </div>
                                            <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium tabular-nums text-secondary-foreground">
                                                {st.productCount}
                                            </span>
                                        </div>
                                        <h3 className="mt-4 font-semibold text-foreground">
                                            {st.label}
                                        </h3>
                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                            {st.id}
                                        </p>
                                    </div>
                                );
                            })}
                        </div>
                    ) : null}

                    {!loading && tab === "catalog" ? (
                        <div className="space-y-4">
                            {hierarchy.length === 0 ? (
                                <EmptyState
                                    title="No catalog data yet"
                                    description='Click "Sync from shops" to pull products, images, barcodes, and shop names from tenant inventories.'
                                />
                            ) : null}
                            {hierarchy.map((shop) => {
                                const shopKey = shop.shopType;
                                const shopOpen = expanded[shopKey] ?? true;
                                const ShopIcon = shopTypeIcon(shop.shopType);
                                return (
                                    <section
                                        key={shopKey}
                                        className="overflow-hidden rounded-2xl border border-[#bfc9c3]/20 bg-surface-card dark:border-white/[0.08] dark:bg-[#141414]"
                                    >
                                        <button
                                            type="button"
                                            onClick={() => toggleExpanded(shopKey)}
                                            className="flex w-full items-center gap-3 px-4 py-4 text-left transition hover:bg-muted/40"
                                        >
                                            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#e6f4ee] text-[#006c49] ring-1 ring-inset ring-[#006c49]/10 dark:bg-[#6ffbbe]/10 dark:text-[#6ffbbe]">
                                                <ShopIcon className="h-5 w-5" />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="font-semibold text-foreground">
                                                    {shop.label}
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    {shop.productCount} products ·{" "}
                                                    {shop.categories.length} categories
                                                </div>
                                            </div>
                                            {shopOpen ? (
                                                <ChevronDown className="h-5 w-5 text-muted-foreground" />
                                            ) : (
                                                <ChevronRight className="h-5 w-5 text-muted-foreground" />
                                            )}
                                        </button>
                                        {shopOpen ? (
                                            <div className="border-t border-border px-4 pb-4 pt-2">
                                                {shop.categories.map((cat) => {
                                                    const catKey = `${shopKey}::${cat.name}`;
                                                    const catOpen = expanded[catKey] ?? false;
                                                    return (
                                                        <div key={catKey} className="mt-2">
                                                            <button
                                                                type="button"
                                                                onClick={() => toggleExpanded(catKey)}
                                                                className="flex w-full items-center justify-between rounded-lg bg-muted/50 px-3 py-2.5 text-left text-sm transition hover:bg-muted"
                                                            >
                                                                <span className="font-medium text-foreground">
                                                                    {cat.name}
                                                                </span>
                                                                <span className="flex items-center gap-2 text-muted-foreground">
                                                                    <span className="tabular-nums">
                                                                        {cat.productCount}
                                                                    </span>
                                                                    {catOpen ? (
                                                                        <ChevronDown className="h-4 w-4" />
                                                                    ) : (
                                                                        <ChevronRight className="h-4 w-4" />
                                                                    )}
                                                                </span>
                                                            </button>
                                                            {catOpen ? (
                                                                <ul className="mt-2 divide-y divide-border rounded-lg border border-border">
                                                                    {cat.products.map((p) => (
                                                                        <li
                                                                            key={p.id}
                                                                            className="flex items-center gap-3 px-3 py-3"
                                                                        >
                                                                            <CatalogProductThumb
                                                                                product={p}
                                                                                size="md"
                                                                            />
                                                                            <div className="min-w-0 flex-1">
                                                                                <CatalogProductMeta product={p} />
                                                                            </div>
                                                                            <span className="hidden shrink-0 rounded-md bg-secondary px-2 py-0.5 text-[11px] text-muted-foreground sm:inline">
                                                                                {p.shopTypeLabel}
                                                                            </span>
                                                                        </li>
                                                                    ))}
                                                                </ul>
                                                            ) : null}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        ) : null}
                                    </section>
                                );
                            })}
                        </div>
                    ) : null}

                    {!loading && tab === "categories" ? (
                        <DataTable
                            headers={["Shop type", "Category", "Products"]}
                            rows={categories.map((c) => [
                                c.shopType,
                                c.name,
                                String(c.productCount),
                            ])}
                            alignRight={[2]}
                        />
                    ) : null}

                    {!loading && tab === "products" ? (
                        <>
                            <div className="overflow-hidden rounded-2xl border border-[#bfc9c3]/20 bg-surface-card dark:border-white/[0.08] dark:bg-[#141414]">
                                <ul className="divide-y divide-border">
                                    {products.map((p) => (
                                        <li
                                            key={p.id}
                                            className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center"
                                        >
                                            <div className="flex min-w-0 flex-1 items-center gap-3">
                                                <CatalogProductThumb product={p} size="lg" />
                                                <div className="min-w-0 flex-1">
                                                    <CatalogProductMeta product={p} />
                                                    <div className="mt-2 flex flex-wrap gap-2">
                                                        <Badge>{p.shopTypeLabel}</Badge>
                                                        <Badge variant="muted">{p.categoryName}</Badge>
                                                        {p.unit ? (
                                                            <Badge variant="muted">{p.unit}</Badge>
                                                        ) : null}
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="shrink-0 text-right text-xs text-muted-foreground">
                                                Synced {formatWhen(p.syncedAt)}
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                                {products.length === 0 ? (
                                    <div className="p-8">
                                        <EmptyState
                                            title="No products found"
                                            description="Try syncing from shops or adjusting your filters."
                                        />
                                    </div>
                                ) : null}
                            </div>
                            <CatalogPagination
                                total={productTotal}
                                page={productPage}
                                pageSize={MASTER_PRODUCT_PAGE_SIZE}
                                onPageChange={setProductPage}
                                disabled={loading}
                            />
                        </>
                    ) : null}

                    {!loading && tab === "sync-logs" ? (
                        <>
                            <p className="text-sm text-muted-foreground">
                                Latest {syncLogs.length} of {syncTotal} entries
                            </p>
                            <DataTable
                                headers={["Time", "Action", "Product", "Shop type", "Status"]}
                                rows={syncLogs.map((log) => [
                                    formatWhen(log.createdAt),
                                    catalogSyncActionLabel(log.action),
                                    log.productName ?? "None",
                                    log.shopType ?? "None",
                                    log.status,
                                ])}
                                statusCol={4}
                            />
                        </>
                    ) : null}
            </div>

            <CatalogAdminZuri token={token} open={zuriOpen} onClose={() => setZuriOpen(false)} />
            <CatalogAdminAccountModal
                token={token}
                open={accountOpen}
                onClose={() => setAccountOpen(false)}
            />
            <CatalogAdminTeamModal
                token={token}
                open={teamOpen}
                onClose={() => setTeamOpen(false)}
            />
        </CatalogAdminShell>
    );
}

function Badge({
    children,
    variant = "default",
}: {
    children: React.ReactNode;
    variant?: "default" | "muted";
}) {
    return (
        <span
            className={cn(
                "inline-flex rounded-md px-2 py-0.5 text-[11px] font-medium",
                variant === "muted"
                    ? "bg-muted text-muted-foreground"
                    : "bg-primary/10 text-foreground"
            )}
        >
            {children}
        </span>
    );
}

function EmptyState({
    title,
    description,
}: {
    title: string;
    description: string;
}) {
    return (
        <div className="rounded-2xl border border-dashed border-[#bfc9c3]/30 bg-surface-card px-6 py-12 text-center dark:border-white/[0.1] dark:bg-[#141414]">
            <p className="font-medium text-foreground">{title}</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{description}</p>
        </div>
    );
}

function DataTable({
    headers,
    rows,
    alignRight = [],
    statusCol,
}: {
    headers: string[];
    rows: string[][];
    alignRight?: number[];
    statusCol?: number;
}) {
    return (
        <div className="overflow-x-auto rounded-2xl border border-[#bfc9c3]/20 bg-surface-card dark:border-white/[0.08] dark:bg-[#141414]">
            <table className="w-full min-w-[36rem] text-left text-sm">
                <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                    <tr>
                        {headers.map((h, i) => (
                            <th
                                key={h}
                                className={cn(
                                    "px-4 py-3 font-medium",
                                    alignRight.includes(i) && "text-right"
                                )}
                            >
                                {h}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row, ri) => (
                        <tr key={ri} className="border-b border-border/60 last:border-0">
                            {row.map((cell, ci) => (
                                <td
                                    key={ci}
                                    className={cn(
                                        "px-4 py-3",
                                        alignRight.includes(ci) && "text-right tabular-nums"
                                    )}
                                >
                                    {statusCol === ci ? (
                                        <span
                                            className={cn(
                                                "inline-flex rounded-full px-2 py-0.5 text-xs font-medium",
                                                cell === "success"
                                                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                                    : "bg-destructive/15 text-destructive"
                                            )}
                                        >
                                            {cell}
                                        </span>
                                    ) : (
                                        cell
                                    )}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
