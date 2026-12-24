"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    ArrowLeft,
    ChevronRight,
    CreditCard,
    LayoutGrid,
    Loader2,
    Mail,
    MapPin,
    Package,
    Phone,
    Plus,
    Receipt,
    Search,
    Settings2,
    Store,
    UserPlus,
    Trash2,
    Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CatalogProductThumb } from "./catalog-product-display";
import { CatalogAddProductModal } from "./catalog-add-product-modal";
import type { CatalogShop, ShopDetailTab, ShopProduct } from "./catalog-admin-types";
import { shopTypeIcon } from "./catalog-admin-types";
import { authHeaders, formatDate } from "./catalog-admin-utils";
import {
    AccountStatusBadge,
    PlanBadge,
    SubscriptionStatusBadge,
} from "./catalog-status-badge";
import { CatalogShopSubscriptionPanel } from "./catalog-shop-subscription-panel";
import { CatalogShopInsightsPanel } from "./catalog-shop-insights-panel";
import { CatalogShopAccountPanel } from "./catalog-shop-account-panel";
import { CatalogShopReferralPanel } from "./catalog-shop-referral-panel";
import { CatalogShopSalesPanel } from "./catalog-shop-sales-panel";
import { CatalogShopCustomersPanel } from "./catalog-shop-customers-panel";
import { CatalogBulkShopDelete } from "./catalog-bulk-shop-delete";
import { CatalogCreateAccountModal } from "./catalog-create-account-modal";
import { DeleteConfirmModal } from "@/app/components/dashboard/ui/delete-confirm-modal";
import {
    CatalogPagination,
    pageOffset,
    PRODUCT_PAGE_SIZE,
    SHOP_PAGE_SIZE,
} from "./catalog-pagination";

/** Link to one shop's management page inside the admin (shareable, opens in a new tab too). */
export function shopHref(id: string) {
    return `/admin/catalog?tab=shops&shop=${encodeURIComponent(id)}`;
}

function setShopInUrl(id: string | null) {
    const url = new URL(window.location.href);
    if ((url.searchParams.get("shop") ?? null) === id) return;
    url.searchParams.set("tab", "shops");
    if (id) url.searchParams.set("shop", id);
    else url.searchParams.delete("shop");
    window.history.pushState({ adminTab: "shops", shop: id }, "", url);
}

type SortKey = "name" | "plan" | "billing" | "location" | "products" | "branches";

function ShopEmails({ emails }: { emails: string[] }) {
    if (emails.length === 0) {
        return <p className="text-xs text-muted-foreground">No registered email</p>;
    }
    return (
        <ul className="space-y-0.5">
            {emails.map((email) => (
                <li
                    key={email}
                    className="flex items-center gap-1.5 truncate text-xs text-muted-foreground"
                >
                    <Mail className="h-3 w-3 shrink-0" aria-hidden />
                    <span className="truncate">{email}</span>
                </li>
            ))}
        </ul>
    );
}

const DETAIL_TABS: { id: ShopDetailTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "products", label: "Products", icon: Package },
    { id: "transactions", label: "Transactions", icon: Receipt },
    { id: "customers", label: "Customers", icon: Users },
    { id: "subscription", label: "Subscription", icon: CreditCard },
    { id: "referral", label: "Referral", icon: UserPlus },
    { id: "account", label: "Account", icon: Settings2 },
    { id: "insights", label: "Insights", icon: LayoutGrid },
];

export function CatalogShopsPanel({
    token,
    focusBusinessId,
}: {
    token: string;
    focusBusinessId?: string | null;
}) {
    const [shopSearch, setShopSearch] = useState("");
    const [shopPage, setShopPage] = useState(0);
    const [productSearch, setProductSearch] = useState("");
    const [appliedProductSearch, setAppliedProductSearch] = useState("");
    const [productPage, setProductPage] = useState(0);
    const [selectedShop, setSelectedShop] = useState<CatalogShop | null>(null);
    const [detailTab, setDetailTab] = useState<ShopDetailTab>("products");
    const [shops, setShops] = useState<CatalogShop[]>([]);
    const [shopTotal, setShopTotal] = useState(0);
    const [shopProducts, setShopProducts] = useState<ShopProduct[]>([]);
    const [productTotal, setProductTotal] = useState(0);
    const [loading, setLoading] = useState(false);
    const [productsLoading, setProductsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [addProductOpen, setAddProductOpen] = useState(false);
    const [createAccountOpen, setCreateAccountOpen] = useState(false);
    const [selectedShops, setSelectedShops] = useState<Map<string, CatalogShop>>(new Map());
    const [shopQuery, setShopQuery] = useState("");
    const [selectedProductIds, setSelectedProductIds] = useState<Set<string>>(new Set());
    const [deletingProducts, setDeletingProducts] = useState(false);
    const [pendingProductDelete, setPendingProductDelete] = useState(false);
    /** undefined until the URL drives navigation; then the URL wins (null = list view). */
    const [urlShopId, setUrlShopId] = useState<string | null | undefined>(undefined);
    const [sortKey, setSortKey] = useState<SortKey>("name");
    const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

    const apiGet = useCallback(
        async <T,>(path: string): Promise<T> => {
            const res = await fetch(path, { headers: authHeaders(token) });
            // A crashed route answers with an empty body; say so instead of "Unexpected end of JSON input".
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(
                    data.error ??
                        `The server could not load this (error ${res.status}). If you just deployed, check that the database schema is up to date (pnpm db:push).`
                );
            }
            return data as T;
        },
        [token]
    );

    const loadShops = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const params = new URLSearchParams({
                limit: String(SHOP_PAGE_SIZE),
                offset: String(pageOffset(shopPage, SHOP_PAGE_SIZE)),
                sort: "name",
            });
            if (shopQuery.trim()) params.set("q", shopQuery.trim());
            const data = await apiGet<{ items: CatalogShop[]; total: number }>(
                `/api/platform/master-catalog/shops?${params}`
            );
            setShops(data.items);
            setShopTotal(data.total);
            const maxPage = Math.max(0, Math.ceil(data.total / SHOP_PAGE_SIZE) - 1);
            if (shopPage > maxPage) setShopPage(maxPage);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load shops");
        } finally {
            setLoading(false);
        }
    }, [apiGet, shopQuery, shopPage]);

    const shopId = selectedShop?.id;
    const selectedShopIdRef = useRef<string | undefined>(shopId);
    useEffect(() => {
        selectedShopIdRef.current = shopId;
    }, [shopId]);

    const fetchProducts = useCallback(
        async (query: string, page: number) => {
            if (!shopId) return;
            setProductsLoading(true);
            setError(null);
            try {
                const params = new URLSearchParams({
                    limit: String(PRODUCT_PAGE_SIZE),
                    offset: String(pageOffset(page, PRODUCT_PAGE_SIZE)),
                    sort: "name",
                    order: "asc",
                });
                if (query.trim()) params.set("q", query.trim());
                const data = await apiGet<{
                    items: ShopProduct[];
                    total: number;
                    shop: CatalogShop;
                }>(
                    `/api/platform/master-catalog/shops/${shopId}/products?${params}`
                );
                // Left this shop (e.g. clicked "All shops") while loading: drop the late answer.
                if (selectedShopIdRef.current !== shopId) return;
                setShopProducts(data.items);
                setProductTotal(data.total);
                setSelectedProductIds(new Set());
                if (data.shop) setSelectedShop(data.shop);
                const maxPage = Math.max(0, Math.ceil(data.total / PRODUCT_PAGE_SIZE) - 1);
                if (page > maxPage) setProductPage(maxPage);
            } catch (err) {
                setError(err instanceof Error ? err.message : "Failed to load products");
            } finally {
                setProductsLoading(false);
            }
        },
        [apiGet, shopId]
    );

    useEffect(() => {
        if (selectedShop) return;
        void loadShops();
    }, [loadShops, selectedShop]);

    const focusId = urlShopId !== undefined ? urlShopId : (focusBusinessId ?? null);

    useEffect(() => {
        if (!focusId || focusId === selectedShopIdRef.current) return;
        let cancelled = false;
        (async () => {
            try {
                const data = await apiGet<{ shop: CatalogShop }>(
                    `/api/platform/master-catalog/shops/${focusId}/products?limit=1&offset=0`
                );
                if (cancelled || !data.shop) return;
                setProductSearch("");
                setAppliedProductSearch("");
                setProductPage(0);
                setDetailTab("products");
                setSelectedShop(data.shop);
            } catch {
                // Shop may have been deleted; stay on list view.
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [focusId, apiGet]);

    useEffect(() => {
        if (!shopId || detailTab !== "products") return;
        void fetchProducts(appliedProductSearch, productPage);
    }, [shopId, detailTab, productPage, appliedProductSearch, fetchProducts]);

    const searchShops = () => {
        setShopQuery(shopSearch);
        setShopPage(0);
    };

    const searchProducts = () => {
        setAppliedProductSearch(productSearch);
        setProductPage(0);
    };

    const allProductsOnPageSelected =
        shopProducts.length > 0 &&
        shopProducts.every((p) => selectedProductIds.has(p.id));

    const toggleAllProducts = () => {
        if (allProductsOnPageSelected) {
            setSelectedProductIds(new Set());
            return;
        }
        setSelectedProductIds(new Set(shopProducts.map((p) => p.id)));
    };

    const toggleProduct = (id: string) => {
        setSelectedProductIds((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const deleteSelectedProducts = async () => {
        if (!selectedShop || selectedProductIds.size === 0) return;
        const ids = Array.from(selectedProductIds);

        setDeletingProducts(true);
        setError(null);
        try {
            const res = await fetch(`/api/platform/businesses/${selectedShop.id}/products`, {
                method: "DELETE",
                headers: {
                    ...authHeaders(token),
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ ids }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
            const deleted = Number(data.deletedProducts ?? ids.length);
            setProductTotal((n) => Math.max(0, n - deleted));
            patchShop({ productCount: Math.max(0, (selectedShop.productCount ?? 0) - deleted) });
            setPendingProductDelete(false);
            await fetchProducts(appliedProductSearch, productPage);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to delete products");
        } finally {
            setDeletingProducts(false);
        }
    };

    const openShop = (shop: CatalogShop) => {
        selectedShopIdRef.current = shop.id;
        setShopInUrl(shop.id);
        setUrlShopId(shop.id);
        window.scrollTo({ top: 0 });
        setProductSearch("");
        setAppliedProductSearch("");
        setProductPage(0);
        setDetailTab("products");
        setSelectedShop(shop);
    };

    const backToShops = (fromHistory = false) => {
        selectedShopIdRef.current = undefined;
        if (!fromHistory) setShopInUrl(null);
        setUrlShopId(null);
        setSelectedShop(null);
        setSelectedProductIds(new Set());
        setShopProducts([]);
        setProductTotal(0);
        setDetailTab("products");
        setProductSearch("");
        setAppliedProductSearch("");
        setProductPage(0);
    };

    // Browser Back/Forward: follow ?shop= in the URL.
    useEffect(() => {
        const onPop = () => {
            const id = new URLSearchParams(window.location.search).get("shop");
            setUrlShopId(id);
            if (!id) backToShopsRef.current(true);
        };
        window.addEventListener("popstate", onPop);
        return () => window.removeEventListener("popstate", onPop);
    }, []);
    const backToShopsRef = useRef(backToShops);
    useEffect(() => {
        backToShopsRef.current = backToShops;
    });

    const patchShop = (patch: Partial<CatalogShop>) => {
        if (!selectedShop) return;
        const next = { ...selectedShop, ...patch };
        setSelectedShop(next);
        setShops((prev) => prev.map((s) => (s.id === next.id ? { ...s, ...patch } : s)));
    };

    const toggleShop = (shop: CatalogShop, e: React.MouseEvent) => {
        e.stopPropagation();
        setSelectedShops((prev) => {
            const next = new Map(prev);
            if (next.has(shop.id)) next.delete(shop.id);
            else next.set(shop.id, shop);
            return next;
        });
    };

    const allPageSelected =
        shops.length > 0 && shops.every((s) => selectedShops.has(s.id));

    const toggleAllPage = () => {
        setSelectedShops((prev) => {
            const next = new Map(prev);
            if (allPageSelected) {
                for (const s of shops) next.delete(s.id);
            } else {
                for (const s of shops) next.set(s.id, s);
            }
            return next;
        });
    };

    const handleBulkDeleted = (deletedIds: string[]) => {
        setSelectedShops((prev) => {
            const next = new Map(prev);
            for (const id of deletedIds) next.delete(id);
            return next;
        });
        setShopTotal((n) => Math.max(0, n - deletedIds.length));
        setShops((prev) => prev.filter((s) => !deletedIds.includes(s.id)));
    };

    const sortBy = (k: SortKey) => {
        if (k === sortKey) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
        else {
            setSortKey(k);
            setSortDir(k === "products" || k === "branches" ? "desc" : "asc");
        }
    };

    const sortedShops = useMemo(() => {
        const PLAN_RANK = { starter: 0, shop: 1, growth: 2, pro: 3 } as const;
        const BILL_RANK = { past_due: 0, canceled: 1, active: 2 } as const;
        const val = (s: CatalogShop): string | number => {
            switch (sortKey) {
                case "plan":
                    return PLAN_RANK[s.plan] ?? 0;
                case "billing":
                    return BILL_RANK[s.subscriptionStatus] ?? 0;
                case "location":
                    return [s.city, s.region].filter(Boolean).join(", ").toLowerCase();
                case "products":
                    return s.productCount;
                case "branches":
                    return s.branchCount;
                default:
                    return s.name.toLowerCase();
            }
        };
        const out = [...shops].sort((x, y) => {
            const a = val(x);
            const b = val(y);
            const c = typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b));
            return sortDir === "asc" ? c : -c;
        });
        return out;
    }, [shops, sortKey, sortDir]);

    if (selectedShop) {
        const ShopIcon = shopTypeIcon(selectedShop.shopType);
        return (
            <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                    <Button type="button" variant="outline" size="sm" onClick={() => backToShops()}>
                        <ArrowLeft className="mr-1.5 h-4 w-4" />
                        All shops
                    </Button>
                    {detailTab === "products" ? (
                        <div className="flex flex-wrap items-center gap-2">
                            <Button type="button" size="sm" onClick={() => setAddProductOpen(true)}>
                                <Plus className="mr-1.5 h-4 w-4" />
                                Add product
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                variant="destructive"
                                disabled={deletingProducts || selectedProductIds.size === 0}
                                onClick={() => setPendingProductDelete(true)}
                            >
                                {deletingProducts ? (
                                    <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                                ) : (
                                    <Trash2 className="mr-1.5 h-4 w-4" />
                                )}
                                Delete selected ({selectedProductIds.size})
                            </Button>
                        </div>
                    ) : null}
                </div>

                <div className="rounded-xl border border-border bg-card p-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div className="flex gap-4">
                            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-muted">
                                <ShopIcon className="h-7 w-7 text-foreground" />
                            </div>
                            <div className="min-w-0">
                                <h2 className="text-xl font-semibold text-foreground">
                                    {selectedShop.name}
                                </h2>
                                <p className="mt-0.5 text-sm text-muted-foreground">
                                    {selectedShop.shopTypeLabel} · {selectedShop.slug}
                                </p>
                                <div className="mt-2 flex flex-wrap gap-2">
                                    <PlanBadge plan={selectedShop.plan} />
                                    <SubscriptionStatusBadge
                                        status={selectedShop.subscriptionStatus}
                                        periodEnd={selectedShop.currentPeriodEnd}
                                    />
                                    <AccountStatusBadge status={selectedShop.status} />
                                </div>
                                {(selectedShop.city || selectedShop.region) && (
                                    <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                                        <MapPin className="h-3.5 w-3.5" />
                                        {[selectedShop.city, selectedShop.region]
                                            .filter(Boolean)
                                            .join(", ")}
                                    </p>
                                )}
                                {selectedShop.phone ? (
                                    <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                                        <Phone className="h-3.5 w-3.5" />
                                        {selectedShop.phone}
                                    </p>
                                ) : null}
                                {selectedShop.broughtByName ? (
                                    <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                                        <UserPlus className="h-3.5 w-3.5" />
                                        Brought by {selectedShop.broughtByName}
                                    </p>
                                ) : null}
                                {selectedShop.contactEmail ? (
                                    <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                                        <Mail className="h-3.5 w-3.5" />
                                        {selectedShop.contactEmail}
                                        <span className="text-[10px] uppercase tracking-wide text-muted-foreground/80">
                                            (shop contact)
                                        </span>
                                    </p>
                                ) : null}
                                <div className="mt-3 rounded-lg bg-muted/40 px-3 py-2">
                                    <p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                                        Registered emails
                                    </p>
                                    <ShopEmails emails={selectedShop.registeredEmails} />
                                    <p className="mt-2 text-[11px] text-muted-foreground">
                                        Edit shop contact email &amp; phone under the{" "}
                                        <button
                                            type="button"
                                            className="font-semibold text-foreground underline-offset-2 hover:underline"
                                            onClick={() => setDetailTab("account")}
                                        >
                                            Account
                                        </button>{" "}
                                        tab.
                                    </p>
                                </div>
                            </div>
                        </div>
                        <div className="grid grid-cols-3 gap-2 sm:gap-3">
                            <MetricPill label="Products" value={productTotal || selectedShop.productCount} />
                            <MetricPill label="Branches" value={selectedShop.branchCount} />
                            <MetricPill
                                label="Period end"
                                value={formatDate(selectedShop.currentPeriodEnd)}
                                small
                            />
                        </div>
                    </div>
                </div>

                <nav className="flex gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1">
                    {DETAIL_TABS.map((t) => {
                        const Icon = t.icon;
                        const active = detailTab === t.id;
                        return (
                            <button
                                key={t.id}
                                type="button"
                                onClick={() => setDetailTab(t.id)}
                                className={cn(
                                    "flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-medium transition",
                                    active
                                        ? "bg-primary text-primary-foreground"
                                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                                )}
                            >
                                <Icon className="h-4 w-4" />
                                <span className="hidden sm:inline">{t.label}</span>
                            </button>
                        );
                    })}
                </nav>

                {detailTab === "subscription" ? (
                    <CatalogShopSubscriptionPanel
                        token={token}
                        shop={selectedShop}
                        onUpdated={patchShop}
                        onDeleted={() => {
                            setShops((prev) => prev.filter((s) => s.id !== selectedShop.id));
                            setSelectedShops((prev) => {
                                const next = new Map(prev);
                                next.delete(selectedShop.id);
                                return next;
                            });
                            setShopTotal((n) => Math.max(0, n - 1));
                            backToShops();
                        }}
                    />
                ) : null}

                {detailTab === "transactions" ? (
                    <CatalogShopSalesPanel token={token} shop={selectedShop} />
                ) : null}

                {detailTab === "customers" ? (
                    <CatalogShopCustomersPanel token={token} shop={selectedShop} />
                ) : null}

                {detailTab === "referral" ? (
                    <CatalogShopReferralPanel
                        token={token}
                        shop={selectedShop}
                        onUpdated={patchShop}
                    />
                ) : null}

                {detailTab === "account" ? (
                    <CatalogShopAccountPanel
                        token={token}
                        shop={selectedShop}
                        onUpdated={patchShop}
                        onProductsCleared={() => {
                            setShopProducts([]);
                            setProductTotal(0);
                            setSelectedProductIds(new Set());
                        }}
                    />
                ) : null}

                {detailTab === "insights" ? (
                    <CatalogShopInsightsPanel
                        token={token}
                        shop={selectedShop}
                        onShopUpdated={patchShop}
                    />
                ) : null}

                {detailTab === "products" ? (
                    <>
                        <div className="rounded-xl border border-border bg-card p-4">
                            <label className="grid gap-1.5 text-sm">
                                <span className="font-medium text-foreground">
                                    Search products in this shop
                                </span>
                                <div className="flex gap-2">
                                    <div className="relative min-w-0 flex-1">
                                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                        <input
                                            value={productSearch}
                                            onChange={(e) => setProductSearch(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === "Enter") searchProducts();
                                            }}
                                            placeholder="Product name, barcode, SKU, category…"
                                            className="w-full rounded-lg border border-input bg-background py-2.5 pl-9 pr-3 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                        />
                                    </div>
                                    <Button
                                        type="button"
                                        onClick={searchProducts}
                                        disabled={productsLoading}
                                    >
                                        Search
                                    </Button>
                                </div>
                            </label>
                        </div>

                        {error ? (
                            <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                                {error}
                            </p>
                        ) : null}

                        {productsLoading ? (
                            <div className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card py-16 text-sm text-muted-foreground">
                                <Loader2 className="h-5 w-5 animate-spin" />
                                Loading products…
                            </div>
                        ) : (
                            <>
                                <div className="overflow-hidden rounded-xl border border-border bg-card">
                                    {shopProducts.length === 0 ? (
                                        <div className="px-6 py-12 text-center text-sm text-muted-foreground">
                                            No products found for this shop.
                                        </div>
                                    ) : (
                                        <>
                                            <div className="flex items-center gap-3 border-b border-border bg-muted/40 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                                <label className="flex items-center gap-2">
                                                    <input
                                                        type="checkbox"
                                                        checked={allProductsOnPageSelected}
                                                        onChange={toggleAllProducts}
                                                        className="size-4 rounded border-input"
                                                    />
                                                    Select page
                                                </label>
                                            </div>
                                            <ul className="divide-y divide-border">
                                                {shopProducts.map((p) => {
                                                    const checked = selectedProductIds.has(p.id);
                                                    return (
                                                        <li
                                                            key={p.id}
                                                            className={cn(
                                                                "flex flex-col gap-3 p-4 sm:flex-row sm:items-center",
                                                                checked && "bg-destructive/5",
                                                            )}
                                                        >
                                                            <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={checked}
                                                                    onChange={() => toggleProduct(p.id)}
                                                                    className="size-4 shrink-0 rounded border-input"
                                                                />
                                                                <CatalogProductThumb product={p} size="lg" />
                                                                <div className="min-w-0 flex-1">
                                                                    <p className="truncate font-medium text-foreground">
                                                                        {p.name}
                                                                    </p>
                                                                    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                                                                        <span>{p.categoryName}</span>
                                                                        {p.barcode ? (
                                                                            <span className="font-mono">
                                                                                {p.barcode}
                                                                            </span>
                                                                        ) : null}
                                                                        {p.sku ? (
                                                                            <span className="font-mono">
                                                                                SKU {p.sku}
                                                                            </span>
                                                                        ) : null}
                                                                    </div>
                                                                    <div className="mt-1.5 flex flex-wrap items-center gap-3">
                                                                        <p className="text-sm font-semibold text-foreground">
                                                                            GHS {p.priceGhs}
                                                                        </p>
                                                                        <p
                                                                            className={cn(
                                                                                "text-xs tabular-nums",
                                                                                p.stock <= 0
                                                                                    ? "text-destructive"
                                                                                    : p.stock <= 5
                                                                                      ? "text-amber-600"
                                                                                      : "text-muted-foreground",
                                                                            )}
                                                                        >
                                                                            {p.stock} in stock
                                                                        </p>
                                                                    </div>
                                                                </div>
                                                            </label>
                                                            <span
                                                                className={cn(
                                                                    "shrink-0 rounded-full px-2 py-0.5 text-xs capitalize",
                                                                    p.status === "active"
                                                                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                                                        : "bg-muted text-muted-foreground",
                                                                )}
                                                            >
                                                                {p.status.replace(/_/g, " ")}
                                                            </span>
                                                        </li>
                                                    );
                                                })}
                                            </ul>
                                        </>
                                    )}
                                </div>

                                <CatalogPagination
                                    total={productTotal}
                                    page={productPage}
                                    pageSize={PRODUCT_PAGE_SIZE}
                                    onPageChange={setProductPage}
                                    disabled={productsLoading}
                                />
                            </>
                        )}

                        <CatalogAddProductModal
                            open={addProductOpen}
                            onClose={() => setAddProductOpen(false)}
                            shop={selectedShop}
                            token={token}
                            onSaved={() => void fetchProducts(appliedProductSearch, productPage)}
                        />
                    </>
                ) : null}
                {pendingProductDelete ? (
                    <DeleteConfirmModal
                        title={`Delete ${selectedProductIds.size} product${selectedProductIds.size === 1 ? "" : "s"}?`}
                        description={
                            <>
                                Permanently remove the selected product
                                {selectedProductIds.size === 1 ? "" : "s"} from{" "}
                                <span className="font-semibold text-foreground">{selectedShop.name}</span>.
                                This cannot be undone.
                            </>
                        }
                        confirmLabel={selectedProductIds.size === 1 ? "Delete product" : "Delete products"}
                        isDeleting={deletingProducts}
                        onCancel={() => {
                            if (!deletingProducts) setPendingProductDelete(false);
                        }}
                        onConfirm={() => void deleteSelectedProducts()}
                    />
                ) : null}
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="text-lg font-semibold text-foreground">Shop accounts</h2>
                    <p className="text-sm text-muted-foreground">
                        Create a login for a new shop, or open an existing one.
                    </p>
                </div>
                <Button type="button" onClick={() => setCreateAccountOpen(true)}>
                    <Plus className="mr-1.5 h-4 w-4" />
                    Create account
                </Button>
            </div>

            <div className="rounded-xl border border-border bg-card p-4">
                <label className="grid gap-1.5 text-sm">
                    <span className="font-medium text-foreground">Search shop name</span>
                    <div className="flex gap-2">
                        <div className="relative min-w-0 flex-1">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <input
                                value={shopSearch}
                                onChange={(e) => setShopSearch(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") searchShops();
                                }}
                                placeholder="Shop name, email, or phone…"
                                className="w-full rounded-lg border border-input bg-background py-2.5 pl-9 pr-3 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            />
                        </div>
                        <Button type="button" onClick={searchShops} disabled={loading}>
                            Search
                        </Button>
                    </div>
                </label>
            </div>

            <CatalogCreateAccountModal
                token={token}
                open={createAccountOpen}
                onClose={() => setCreateAccountOpen(false)}
                onCreated={() => void loadShops()}
            />

            <CatalogBulkShopDelete
                token={token}
                shops={Array.from(selectedShops.values())}
                selectedIds={new Set(selectedShops.keys())}
                onClearSelection={() => setSelectedShops(new Map())}
                onDeleted={handleBulkDeleted}
            />

            {error ? (
                <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                    {error}
                </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-muted-foreground">
                    {shopTotal} shops · click a shop name to manage it, or tick several to delete
                </p>

            </div>

            {loading ? (
                <div className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card py-16 text-sm text-muted-foreground">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Loading shops…
                </div>
            ) : shops.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border bg-card px-6 py-12 text-center">
                    <Store className="mx-auto h-10 w-10 text-muted-foreground" />
                    <p className="mt-3 font-medium text-foreground">No shops found</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Try a different search or register businesses on VentraPOS first.
                    </p>
                </div>
            ) : (
                <>
                    <div className="overflow-x-auto rounded-xl border bg-card">
                        <table className="w-full min-w-[44rem] text-left text-[13.5px]">
                            <thead>
                                <tr>
                                    <th className="w-10 px-4 py-2.5">
                                        <input
                                            type="checkbox"
                                            checked={allPageSelected}
                                            onChange={toggleAllPage}
                                            aria-label="Select all shops on this page"
                                            className="size-4 rounded border-input align-middle"
                                        />
                                    </th>
                                    <SortHeader k="name" label="Shop" sortKey={sortKey} dir={sortDir} onSort={sortBy} />
                                    <SortHeader k="plan" label="Plan" sortKey={sortKey} dir={sortDir} onSort={sortBy} />
                                    <SortHeader k="billing" label="Billing" sortKey={sortKey} dir={sortDir} onSort={sortBy} />
                                    <SortHeader k="location" label="Location" sortKey={sortKey} dir={sortDir} onSort={sortBy} />
                                    <SortHeader k="products" label="Products" sortKey={sortKey} dir={sortDir} onSort={sortBy} right />
                                    <SortHeader k="branches" label="Branches" sortKey={sortKey} dir={sortDir} onSort={sortBy} right />
                                    <th className="px-4 py-2.5 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {sortedShops.map((shop) => {
                                    const checked = selectedShops.has(shop.id);
                                    const href = shopHref(shop.id);
                                    const go = (e: React.MouseEvent) => {
                                        // Let Ctrl/Cmd/Shift/middle-click open a new tab as normal links do.
                                        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                                        e.preventDefault();
                                        openShop(shop);
                                    };
                                    const location = [shop.city, shop.region].filter(Boolean).join(", ");
                                    return (
                                        <tr
                                            key={shop.id}
                                            className={cn(
                                                "border-b border-[var(--admin-line)] last:border-0",
                                                checked && "bg-[#006c49]/[0.05] dark:bg-[#6ffbbe]/[0.05]"
                                            )}
                                        >
                                            <td className="px-4 py-3">
                                                <input
                                                    type="checkbox"
                                                    checked={checked}
                                                    onChange={() => undefined}
                                                    onClick={(e) => toggleShop(shop, e)}
                                                    aria-label={`Select ${shop.name}`}
                                                    className="size-4 rounded border-input align-middle"
                                                />
                                            </td>
                                            <td className="max-w-[16rem] px-3 py-3">
                                                <a
                                                    href={href}
                                                    onClick={go}
                                                    className="block truncate font-semibold text-[#006c49] underline-offset-2 hover:underline focus-visible:underline focus-visible:outline-none dark:text-[#6ffbbe]"
                                                >
                                                    {shop.name}
                                                </a>
                                                <span className="block truncate text-[12px] text-muted-foreground">
                                                    {shop.shopTypeLabel}
                                                    {shop.onboardingCompleted ? "" : " · setup not finished"}
                                                </span>
                                            </td>
                                            <td className="px-3 py-3">
                                                <PlanBadge plan={shop.plan} />
                                            </td>
                                            <td className="px-3 py-3">
                                                <SubscriptionStatusBadge
                                                    status={shop.subscriptionStatus}
                                                    periodEnd={shop.currentPeriodEnd}
                                                />
                                            </td>
                                            <td className="max-w-[16rem] truncate px-3 py-3 text-muted-foreground" title={location}>
                                                {location || "None"}
                                            </td>
                                            <td className="px-3 py-3 text-right tabular-nums">{shop.productCount}</td>
                                            <td className="px-3 py-3 text-right tabular-nums">{shop.branchCount}</td>
                                            <td className="px-4 py-3 text-right">
                                                <a
                                                    href={href}
                                                    onClick={go}
                                                    className="inline-flex items-center gap-0.5 whitespace-nowrap text-[13px] font-medium text-[#006c49] hover:underline dark:text-[#6ffbbe]"
                                                >
                                                    Manage
                                                    <ChevronRight className="size-3.5" aria-hidden />
                                                </a>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    <CatalogPagination
                        total={shopTotal}
                        page={shopPage}
                        pageSize={SHOP_PAGE_SIZE}
                        onPageChange={setShopPage}
                        disabled={loading}
                    />
                </>
            )}
        </div>
    );
}

function MetricPill({
    label,
    value,
    small,
}: {
    label: string;
    value: number | string;
    small?: boolean;
}) {
    return (
        <div className="rounded-xl bg-muted/50 px-3 py-2.5 text-center">
            <p
                className={cn(
                    "font-semibold tabular-nums text-foreground",
                    small ? "text-xs" : "text-xl"
                )}
            >
                {value}
            </p>
            <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                {label}
            </p>
        </div>
    );
}

function SortHeader({
    k,
    label,
    sortKey,
    dir,
    onSort,
    right,
}: {
    k: SortKey;
    label: string;
    sortKey: SortKey;
    dir: "asc" | "desc";
    onSort: (k: SortKey) => void;
    right?: boolean;
}) {
    const active = k === sortKey;
    return (
        <th
            className={cn("px-3 py-2.5", right && "text-right")}
            aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : "none"}
        >
            <button
                type="button"
                onClick={() => onSort(k)}
                className={cn(
                    "inline-flex items-center gap-1 uppercase tracking-[inherit] hover:text-foreground",
                    active && "text-foreground"
                )}
            >
                {label}
                <span className={cn("text-[9px]", !active && "opacity-0")} aria-hidden>
                    {dir === "asc" ? "▲" : "▼"}
                </span>
            </button>
        </th>
    );
}
