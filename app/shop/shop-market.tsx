"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpDown,
  Banknote,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  MapPin,
  MessageCircle,
  Search,
  ShoppingCart,
  SlidersHorizontal,
  Smartphone,
  Store,
  Trash2,
  User,
  X,
} from "lucide-react";
import { BrandMark } from "@/app/components/brand-mark";
import { ThemeToggle } from "@/app/components/theme-toggle";
import { CustomerLiveAlerts } from "@/app/components/shop/customer-live-alerts";
import { OrderChat, type ChatMessage } from "@/app/components/shop/order-chat";
import {
  HeroCarousel,
  PriceTag,
  ProductCardSkeleton,
  ProductThumb,
  QtyStepper,
  SheetCloseButton,
  ShopBottomNav,
  ShopProductCard,
  TrustStrip,
  CategoryIcon,
  toneFor,
} from "@/app/components/shop/storefront";
import { preferenceGroups, preferenceSummary } from "@/app/shop/shop-preferences";
import {
  flushOrders,
  isNetworkError,
  loadCatalog,
  loadShopper,
  queueOrder,
  queuedOrders,
  saveCatalog,
  saveShopper,
} from "@/app/shop/shop-offline";
import { getOfflineWindow, markOnline, OFFLINE_LIMIT_DAYS } from "@/app/lib/offline/offline-window";
import {
  LOW_STOCK,
  SORT_LABELS,
  formatGhs,
  type CartChoice,
  type CartLine,
  type Listing,
  type SortKey,
} from "@/app/shop/shop-types";

type Shopper = {
  id: string;
  phone: string;
  region: string;
};

const CART_KEY = "ventra-shop-cart";
const PAGE_SIZE = 24;

type ShopOption = { id: string; name: string; place: string; type: string; count: number };

type PlacedOrder = {
  shopName: string;
  invoiceId: string;
  totalGhs: number;
  conversationId: string;
};

type Step = "browse" | "cart" | "account" | "pay" | "done" | "saved";

function countBy(items: Listing[], pick: (item: Listing) => string) {
  const counts = new Map<string, number>();
  for (const item of items) {
    const name = pick(item);
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

function sortListings(items: Listing[], sort: SortKey) {
  const copy = [...items];
  if (sort === "price-asc") return copy.sort((a, b) => Number(a.priceGhs) - Number(b.priceGhs));
  if (sort === "price-desc") return copy.sort((a, b) => Number(b.priceGhs) - Number(a.priceGhs));
  if (sort === "name") return copy.sort((a, b) => a.name.localeCompare(b.name));
  // Recommended: things with photos first, then the catalogue's own order.
  return copy.sort((a, b) => Number(Boolean(b.imageSrc)) - Number(Boolean(a.imageSrc)));
}

function FilterOption({
  active,
  label,
  hint,
  count,
  onClick,
}: {
  active: boolean;
  label: string;
  hint?: string;
  count: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left transition-colors ${
        active
          ? "bg-[#003527] text-white dark:bg-[#6ffbbe] dark:text-[#003527]"
          : "text-[#1c2622] hover:bg-[#f2f5f3] dark:text-zinc-100 dark:hover:bg-white/5"
      }`}
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] font-medium">{label}</span>
        {hint ? (
          <span className={`block truncate text-[11.5px] ${active ? "opacity-75" : "text-[#6f7c76]"}`}>{hint}</span>
        ) : null}
      </span>
      <span className={`shrink-0 text-[12px] tabular-nums ${active ? "opacity-80" : "text-[#6f7c76]"}`}>
        {count.toLocaleString()}
      </span>
    </button>
  );
}

const STEP_ORDER: Step[] = ["cart", "account", "pay", "done"];

function CheckoutSteps({ step, signedIn }: { step: Step; signedIn: boolean }) {
  const steps = signedIn
    ? ([["cart", "Cart"], ["pay", "Payment"], ["done", "Done"]] as const)
    : ([["cart", "Cart"], ["account", "Sign in"], ["pay", "Payment"], ["done", "Done"]] as const);
  const at = STEP_ORDER.indexOf(step);
  return (
    <ol className="mb-5 flex items-center gap-2 text-[12px] font-semibold">
      {steps.map(([id, label], index) => {
        const done = STEP_ORDER.indexOf(id) < at;
        const current = id === step;
        return (
          <li key={id} className={`flex min-w-0 items-center gap-2 ${index < steps.length - 1 ? "flex-1" : ""}`}>
            <span
              className={`flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] ${
                current
                  ? "bg-[#003527] text-white dark:bg-[#6ffbbe] dark:text-[#003527]"
                  : done
                    ? "bg-[#e1f2ea] text-[#006c49] dark:bg-[#6ffbbe]/15 dark:text-[#6ffbbe]"
                    : "bg-[#eef1ef] text-[#6f7c76] dark:bg-white/10 dark:text-zinc-400"
              }`}
            >
              {done ? <CircleCheck className="size-3.5" /> : index + 1}
            </span>
            <span className={`truncate ${current ? "text-[#14261e] dark:text-white" : "hidden text-[#6f7c76] sm:inline dark:text-zinc-400"}`}>
              {label}
            </span>
            {index < steps.length - 1 ? <span className="h-px min-w-2 flex-1 bg-[#e3e8e5] dark:bg-white/10" /> : null}
          </li>
        );
      })}
    </ol>
  );
}

export function ShopMarket() {
  const [products, setProducts] = useState<Listing[]>([]);
  const [category, setCategory] = useState("All");
  const [shopType, setShopType] = useState("All");
  const [shopId, setShopId] = useState("All");
  const [sort, setSort] = useState<SortKey>("recommended");
  const [shown, setShown] = useState<{ key: string; count: number }>({ key: "", count: PAGE_SIZE });
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [shopQuery, setShopQuery] = useState("");
  const [query, setQuery] = useState("");
  const [cartReady, setCartReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [picking, setPicking] = useState<Listing | null>(null);
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [pickQty, setPickQty] = useState(1);
  const [pickNote, setPickNote] = useState("");
  const [addedFlash, setAddedFlash] = useState<string | null>(null);
  const [step, setStep] = useState<Step>("browse");
  const [confirmClear, setConfirmClear] = useState(false);
  const [shopper, setShopper] = useState<Shopper | null>(null);
  const [payment, setPayment] = useState<"momo" | "delivery">("delivery");
  const [busy, setBusy] = useState(false);
  const [orders, setOrders] = useState<PlacedOrder[]>([]);
  const [threadId, setThreadId] = useState<string | null>(null);
  const [mobileThread, setMobileThread] = useState(false);
  /** Products are from the copy saved on this device (no internet). */
  const [offlineCatalog, setOfflineCatalog] = useState(false);
  /** Orders saved on this device, waiting for the internet. */
  const [waitingOrders, setWaitingOrders] = useState(0);
  const [offlineNote, setOfflineNote] = useState("");
  const [threadMessages, setThreadMessages] = useState<ChatMessage[]>([]);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!addedFlash) return;
    const timer = window.setTimeout(() => setAddedFlash(null), 1100);
    return () => window.clearTimeout(timer);
  }, [addedFlash]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch("/api/shop/catalog").then((res) => res.json()),
      fetch("/api/shop/session").then((res) => res.json()),
    ])
      .then(([catalog, session]) => {
        if (cancelled) return;
        const list = Array.isArray(catalog.products) ? catalog.products : [];
        setProducts(list);
        setShopper(session.shopper ?? null);
        if (list.length) saveCatalog(list);
        saveShopper(session.shopper ?? null);
      })
      .catch(() => {
        if (cancelled) return;
        // No internet: open the shop from the copy saved on this device.
        const saved = loadCatalog<Listing>();
        if (saved?.length) {
          setProducts(saved);
          setShopper(loadShopper<Shopper>());
          setOfflineCatalog(true);
        } else {
          setError("The shop could not load. Connect to the internet once so the shop can be saved on this device.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Send orders saved offline as soon as the internet is back.
  useEffect(() => {
    let cancelled = false;
    const send = async () => {
      setWaitingOrders(queuedOrders().length);
      if (!navigator.onLine) return;
      markOnline();
      if (queuedOrders().length === 0) return;
      const result = await flushOrders();
      if (cancelled) return;
      setWaitingOrders(result.waiting);
      if (result.placed.length) {
        setOrders(result.placed as PlacedOrder[]);
        setThreadId((result.placed[0] as PlacedOrder | undefined)?.conversationId ?? null);
        setMobileThread(false);
        setOfflineCatalog(false);
        setStep((current) => (current === "saved" || current === "browse" ? "done" : current));
      }
      const notes: string[] = [];
      if (result.refused.length) notes.push(`A saved order could not be sent: ${result.refused.join(" ")}`);
      if (result.expired) notes.push(`An order saved more than ${OFFLINE_LIMIT_DAYS} days ago was not sent. Please order again.`);
      setOfflineNote(notes.join(" "));
    };
    send();
    window.addEventListener("online", send);
    const timer = window.setInterval(send, 30_000);
    return () => {
      cancelled = true;
      window.removeEventListener("online", send);
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(CART_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CartLine[];
        if (Array.isArray(parsed)) setCart(parsed);
      }
    } catch {
      // A bad saved cart should not block shopping.
    }
    setCartReady(true);
  }, []);

  useEffect(() => {
    if (!cartReady) return;
    sessionStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart, cartReady]);

  // The list toolbar sticks right under the app bar, whose height changes with the screen.
  useEffect(() => {
    const header = headerRef.current;
    const root = topRef.current;
    if (!header || !root) return;
    const observer = new ResizeObserver(() => {
      root.style.setProperty("--shop-header", `${header.offsetHeight}px`);
    });
    observer.observe(header);
    return () => observer.disconnect();
  }, []);

  // Lock the page behind open sheets so the list does not scroll under a finger.
  useEffect(() => {
    if (!picking && !filtersOpen) return;
    const desktop = window.matchMedia("(min-width: 1024px)").matches;
    if (desktop && !picking) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [picking, filtersOpen]);

  const searched = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return products;
    return products.filter((item) =>
      [item.name, item.shopName, item.shopType, item.categoryName, item.region, item.place].some((value) =>
        (value ?? "").toLowerCase().includes(needle),
      ),
    );
  }, [products, query]);

  const shopTypes = useMemo(() => countBy(searched, (item) => item.shopType || "Other"), [searched]);

  const shops = useMemo(() => {
    const source = shopType === "All" ? searched : searched.filter((item) => item.shopType === shopType);
    const buckets = new Map<string, ShopOption>();
    for (const item of source) {
      const current = buckets.get(item.shopId);
      if (current) current.count += 1;
      else
        buckets.set(item.shopId, {
          id: item.shopId,
          name: item.shopName,
          place: item.place || item.region,
          type: item.shopType,
          count: 1,
        });
    }
    return [...buckets.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [searched, shopType]);

  const narrowed = useMemo(
    () =>
      searched.filter(
        (item) =>
          (shopType === "All" || item.shopType === shopType) && (shopId === "All" || item.shopId === shopId),
      ),
    [searched, shopType, shopId],
  );

  const visibleCategories = useMemo(() => countBy(narrowed, (item) => item.categoryName), [narrowed]);

  const listed = useMemo(
    () => sortListings(category === "All" ? narrowed : narrowed.filter((item) => item.categoryName === category), sort),
    [narrowed, category, sort],
  );

  // How many cards to show grows as the shopper scrolls; any filter change starts over.
  const filterKey = [query.trim(), shopType, shopId, category, sort].join("|");
  const shownCount = shown.key === filterKey ? shown.count : PAGE_SIZE;
  const pageItems = listed.slice(0, shownCount);
  const hasMore = listed.length > shownCount;

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShown({ key: filterKey, count: shownCount + PAGE_SIZE });
        }
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, filterKey, shownCount]);

  const activeFilters = [shopType, shopId, category].filter((value) => value !== "All").length;
  const browsing = !query.trim() && activeFilters === 0;
  const selectedShop = shops.find((shop) => shop.id === shopId);
  const shopNeedle = shopQuery.trim().toLowerCase();
  const shopChoices = shops.filter(
    (shop) => !shopNeedle || shop.name.toLowerCase().includes(shopNeedle) || shop.place.toLowerCase().includes(shopNeedle),
  );

  const itemCount = cart.reduce((sum, line) => sum + line.qty, 0);
  const total = cart.reduce((sum, line) => sum + Number(line.unitPriceGhs) * line.qty, 0);
  const cartShops = new Set(cart.map((line) => line.shopId)).size;
  const pickingGroups = picking ? preferenceGroups(picking) : [];
  const pickingReady = pickingGroups.every((group) => picked[group.label]);

  const cartByShop = useMemo(() => {
    const groups = new Map<string, { shopName: string; place: string; lines: CartLine[] }>();
    for (const line of cart) {
      const group = groups.get(line.shopId);
      if (group) group.lines.push(line);
      else groups.set(line.shopId, { shopName: line.shopName, place: line.place || line.region, lines: [line] });
    }
    return [...groups.entries()];
  }, [cart]);

  function goTop() {
    topRef.current?.scrollIntoView({ block: "start" });
  }

  function clearFilters() {
    setCategory("All");
    setShopType("All");
    setShopId("All");
    setQuery("");
    setShopQuery("");
  }

  function pickLimit(product: Listing, selection: Record<string, string>) {
    const caps = [product.sellable];
    for (const group of preferenceGroups(product)) {
      const option = group.options.find((item) => item.label === selection[group.label]);
      if (typeof option?.sellable === "number") caps.push(option.sellable);
    }
    return Math.max(1, Math.min(...caps));
  }

  function simpleCartLine(productId: string) {
    return cart.find((line) => line.id === productId && line.choices.length === 0) ?? null;
  }

  function productCartQty(productId: string) {
    return cart.filter((line) => line.id === productId).reduce((sum, line) => sum + line.qty, 0);
  }

  function openProduct(product: Listing) {
    setPicking(product);
    setPicked({});
    setPickQty(1);
    setPickNote("");
    setError("");
  }

  function quickAdd(product: Listing) {
    if (preferenceGroups(product).length > 0) {
      openProduct(product);
      return;
    }
    if (simpleCartLine(product.id)) return;
    commitAdd(product, [], 1);
    setAddedFlash(product.id);
  }

  function commitAdd(product: Listing, choices: CartChoice[], quantity: number) {
    const lineKey = `${product.id}|${choices.map((choice) => `${choice.group}:${choice.label}`).join("|")}`;
    const priced = [...choices].reverse().find((choice) => choice.priceGhs);
    const unitPriceGhs = priced?.priceGhs ?? product.priceGhs;
    const caps = [product.sellable, ...choices.flatMap((choice) => (typeof choice.sellable === "number" ? [choice.sellable] : []))];
    const sellable = Math.max(1, Math.min(...caps));
    const nextQty = Math.min(Math.max(1, quantity), sellable);
    setCart((current) => {
      const found = current.find((line) => line.lineKey === lineKey);
      if (found) {
        return current.map((line) =>
          line.lineKey === lineKey ? { ...line, qty: Math.min(line.qty + nextQty, sellable) } : line,
        );
      }
      return [...current, { ...product, qty: nextQty, lineKey, choices, unitPriceGhs, sellable }];
    });
    setError("");
  }

  function confirmPick() {
    if (!picking || !pickingReady) return;
    const choices = pickingGroups.flatMap((group) => {
      const option = group.options.find((item) => item.label === picked[group.label]);
      return option ? [{ ...option, group: group.label }] : [];
    });
    const note = pickNote.trim().slice(0, 180);
    if (note) choices.push({ group: "Note", label: note });
    const addedId = picking.id;
    commitAdd(picking, choices, pickQty);
    setAddedFlash(addedId);
    setPicking(null);
  }

  function setQty(lineKey: string, qty: number) {
    setCart((current) =>
      current.map((line) => (line.lineKey === lineKey ? { ...line, qty } : line)).filter((line) => line.qty > 0),
    );
  }

  function removeLine(lineKey: string) {
    setCart((current) => current.filter((line) => line.lineKey !== lineKey));
  }

  function goToStep(next: Step) {
    setPicking(null);
    setFiltersOpen(false);
    setConfirmClear(false);
    setStep(next);
    window.scrollTo({ top: 0 });
  }

  /** No internet: keep the order on this device and send it when the connection is back. */
  function saveOrderOffline(body: unknown) {
    if (getOfflineWindow().expired) {
      setError(`You have been offline for more than ${OFFLINE_LIMIT_DAYS} days. Connect to the internet to order.`);
      return;
    }
    queueOrder({ body, totalGhs: total, itemCount });
    setWaitingOrders(queuedOrders().length);
    setCart([]);
    goToStep("saved");
  }

  async function placeOrder() {
    setBusy(true);
    setError("");
    const body = {
      paymentMethod: payment,
      lines: cart.map((line) => {
        const variationIds = line.choices.flatMap((choice) => (choice.variationId ? [choice.variationId] : []));
        return {
          productId: line.id,
          quantity: line.qty,
          variationId: variationIds.length === 1 ? variationIds[0] : undefined,
          preferences: preferenceSummary(line.choices) || undefined,
        };
      }),
    };
    if (!navigator.onLine) {
      saveOrderOffline(body);
      setBusy(false);
      return;
    }
    try {
      let res: Response;
      try {
        res = await fetch("/api/shop/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      } catch (err) {
        if (isNetworkError(err)) {
          saveOrderOffline(body);
          return;
        }
        throw err;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(typeof data.error === "string" ? data.error : "Could not place the order");
      const placed = Array.isArray(data.orders) ? data.orders : [];
      setOrders(placed);
      setThreadId(placed[0]?.conversationId ?? null);
      setMobileThread(false);
      setCart([]);
      goToStep("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not place the order");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!threadId || step !== "done") return;
    let cancelled = false;
    const pull = () => {
      fetch(`/api/shop/conversations/${threadId}`)
        .then((res) => res.json())
        .then((data) => {
          if (!cancelled && Array.isArray(data.messages)) setThreadMessages(data.messages);
        })
        .catch(() => {});
    };
    pull();
    const timer = window.setInterval(pull, 5000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [threadId, step]);

  async function sendToShop(body: string) {
    if (!threadId) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/shop/conversations/${threadId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(typeof data.error === "string" ? data.error : "Could not send");
      setThreadMessages((current) => [...current, data.message]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send");
    } finally {
      setBusy(false);
    }
  }

  const filterPanel = (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 pb-4 lg:px-0">
        <section>
          <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-[#6f7c76]">Shop type</h3>
          <div className="flex flex-wrap gap-2">
            {[{ name: "All", count: shopTypes.reduce((sum, item) => sum + item.count, 0) }, ...shopTypes].map((item) => {
              const on = shopType === item.name;
              return (
                <button
                  key={item.name}
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    setShopType(item.name);
                    setShopId("All");
                    setCategory("All");
                  }}
                  className={`rounded-full px-3.5 py-2 text-[13px] font-medium transition-colors ${
                    on
                      ? "bg-[#003527] text-white dark:bg-[#6ffbbe] dark:text-[#003527]"
                      : "bg-[#f2f5f3] text-[#1c2622] hover:bg-[#e6ece8] dark:bg-white/5 dark:text-zinc-200"
                  }`}
                >
                  {item.name === "All" ? "All types" : item.name}
                  <span className="ml-1.5 opacity-60 tabular-nums">{item.count}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section>
          <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-[#6f7c76]">Categories</h3>
          <div className="space-y-0.5">
            <FilterOption
              active={category === "All"}
              label="All categories"
              count={narrowed.length}
              onClick={() => setCategory("All")}
            />
            {visibleCategories.map((item) => (
              <FilterOption
                key={item.name}
                active={category === item.name}
                label={item.name}
                count={item.count}
                onClick={() => setCategory(item.name)}
              />
            ))}
          </div>
        </section>

        <section>
          <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-[#6f7c76]">Shops</h3>
          {shops.length > 6 ? (
            <label className="relative mb-2 block">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#6f7c76]" />
              <input
                value={shopQuery}
                onChange={(event) => setShopQuery(event.target.value)}
                placeholder="Find a shop"
                aria-label="Find a shop"
                className="h-10 w-full rounded-xl bg-[#f2f5f3] pl-9 pr-3 text-base outline-none placeholder:text-[#8a958f] focus:ring-2 focus:ring-[#006c49]/30 dark:bg-white/5 sm:text-sm"
              />
            </label>
          ) : null}
          <div className="space-y-0.5">
            <FilterOption
              active={shopId === "All"}
              label="All shops"
              count={shops.reduce((sum, shop) => sum + shop.count, 0)}
              onClick={() => {
                setShopId("All");
                setCategory("All");
              }}
            />
            {shopChoices.map((shop) => (
              <FilterOption
                key={shop.id}
                active={shopId === shop.id}
                label={shop.name}
                hint={shop.place}
                count={shop.count}
                onClick={() => {
                  setShopId(shop.id);
                  setCategory("All");
                }}
              />
            ))}
            {shopNeedle && shopChoices.length === 0 ? (
              <p className="px-3 py-2 text-sm text-[#6f7c76]">No shop matches that.</p>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );

  const signedIn = Boolean(shopper);

  return (
    <div ref={topRef} className="shop-paper flex min-h-full flex-1 flex-col text-[#14261e] dark:text-zinc-100">
      {/* App bar: brand, search, account and cart. Sticks while scrolling. */}
      <header ref={headerRef} className="sticky top-0 z-50 bg-gradient-to-br from-[#003527] to-[#064e3b] text-white shadow-[0_10px_30px_-20px_rgba(0,53,39,0.9)] dark:from-[#0b1512] dark:to-[#0f1f19]">
        <div className="mx-auto flex w-full max-w-[90rem] flex-wrap items-center gap-x-3 gap-y-2.5 px-3 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6 lg:flex-nowrap lg:gap-6 lg:px-8 lg:py-3.5">
          <div className="flex min-w-0 flex-1 items-center gap-2 lg:flex-none">
            {step !== "browse" ? (
              <button
                type="button"
                onClick={() => goToStep(step === "pay" || step === "account" ? "cart" : "browse")}
                aria-label="Back"
                className="-ml-1 flex size-9 items-center justify-center rounded-full hover:bg-white/10"
              >
                <ArrowLeft className="size-5" />
              </button>
            ) : null}
            <Link href="/" className="flex min-w-0 items-center gap-2">
              <BrandMark size={30} className="ring-white/20" />
              <span className="truncate font-[family-name:var(--font-display)] text-[16px] font-bold tracking-tight">
                VentraPOS <span className="font-medium text-[#9ee6c4]">Shop</span>
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-1 lg:order-3 lg:ml-auto">
            <span className="[&>button]:text-white [&>button:hover]:bg-white/10">
              <ThemeToggle compact />
            </span>
            <Link
              href={signedIn ? "/customer" : "/login?as=customer&next=/shop"}
              className="hidden h-10 items-center gap-2 rounded-full px-3 text-[13px] font-semibold hover:bg-white/10 sm:inline-flex"
            >
              <User className="size-[18px]" />
              <span className="leading-tight">
                <span className="block text-[10.5px] font-medium text-white/70">{signedIn ? "Hello" : "Welcome"}</span>
                {signedIn ? "Account" : "Sign in"}
              </span>
            </Link>
            <button
              type="button"
              onClick={() => goToStep("cart")}
              aria-label={`Cart, ${itemCount} items`}
              className="relative inline-flex h-10 items-center gap-2 rounded-full px-2.5 hover:bg-white/10 sm:px-3"
            >
              <span className="relative">
                <ShoppingCart className="size-[22px]" />
                {itemCount > 0 ? (
                  <span className="absolute -right-2 -top-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#ffc220] px-1 text-[10px] font-bold text-[#14261e] tabular-nums">
                    {itemCount > 99 ? "99+" : itemCount}
                  </span>
                ) : null}
              </span>
              <span className="hidden text-[13px] font-semibold tabular-nums sm:inline">{formatGhs(total)}</span>
            </button>
          </div>

          {step === "browse" ? (
            <label className="relative order-last block w-full lg:order-2 lg:max-w-2xl lg:flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-[#5b6b64]" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search products, shops and places"
                aria-label="Search the shop"
                className="h-11 w-full rounded-full bg-[#fff] pl-11 pr-11 text-base text-[#14261e] shadow-sm outline-none placeholder:text-[#7d8a84] focus:ring-4 focus:ring-[#ffc220]/50 dark:bg-[#1b2622] dark:text-white sm:text-[15px] [&::-webkit-search-cancel-button]:hidden"
              />
              {query ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setQuery("")}
                  className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-[#5b6b64] hover:bg-black/5"
                >
                  <X className="size-4" />
                </button>
              ) : null}
            </label>
          ) : null}
        </div>
        {step === "browse" && shopper ? (
          <div className="border-t border-white/10 bg-black/10">
            <p className="mx-auto flex max-w-[90rem] items-center gap-1.5 px-3 py-1.5 text-[12px] text-white/85 sm:px-6 lg:px-8">
              <MapPin className="size-3.5" />
              Shopping in <span className="font-semibold text-white">{shopper.region}</span>
            </p>
          </div>
        ) : null}
      </header>

      <div className="mx-auto flex w-full max-w-[90rem] flex-1 flex-col px-3 pb-36 pt-4 sm:px-6 lg:px-8 lg:pb-12">
        {shopper ? <CustomerLiveAlerts /> : null}

        {offlineCatalog || waitingOrders > 0 || offlineNote ? (
          <p className="mb-4 rounded-2xl bg-amber-50 px-4 py-3 text-[13px] text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
            {offlineCatalog ? "You're offline. These are the products saved on this device; prices and stock may have changed. " : ""}
            {waitingOrders > 0
              ? `${waitingOrders} ${waitingOrders === 1 ? "order is" : "orders are"} saved on this device and will be sent to the shop when you're back online. `
              : ""}
            {offlineNote}
          </p>
        ) : null}

        {error ? (
          <p className="mb-4 rounded-2xl bg-red-50 px-4 py-3 text-[13px] text-red-800 dark:bg-red-500/10 dark:text-red-200">
            {error}
          </p>
        ) : null}

        {step === "browse" ? (
          <div className="flex items-start gap-8">
            <aside className="sticky top-[calc(var(--shop-header,4.5rem)+1rem)] hidden max-h-[calc(100dvh-var(--shop-header,4.5rem)-2rem)] w-64 shrink-0 flex-col lg:flex">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-[family-name:var(--font-display)] text-[17px] font-bold">Browse</h2>
                {activeFilters > 0 ? (
                  <button type="button" onClick={clearFilters} className="text-[13px] font-semibold text-[#006c49] hover:underline dark:text-[#6ffbbe]">
                    Clear all
                  </button>
                ) : null}
              </div>
              {filterPanel}
            </aside>

            <div className="min-w-0 flex-1 space-y-6">
              {browsing ? (
                <>
                  <HeroCarousel />
                  <TrustStrip />

                  {visibleCategories.length > 0 ? (
                    <section>
                      <div className="mb-3 flex items-end justify-between">
                        <h2 className="font-[family-name:var(--font-display)] text-[18px] font-bold">Shop by category</h2>
                        <button
                          type="button"
                          onClick={() => setFiltersOpen(true)}
                          className="flex items-center text-[13px] font-semibold text-[#006c49] lg:hidden dark:text-[#6ffbbe]"
                        >
                          See all <ChevronRight className="size-4" />
                        </button>
                      </div>
                      <ul className="-mx-3 flex gap-3 overflow-x-auto px-3 pb-1 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] lg:px-0 [&::-webkit-scrollbar]:hidden">
                        {visibleCategories.map((item) => {
                          return (
                            <li key={item.name} className="w-[4.75rem] shrink-0 lg:w-auto">
                              <button
                                type="button"
                                onClick={() => {
                                  setCategory(item.name);
                                  goTop();
                                }}
                                className="group flex w-full flex-col items-center gap-1.5 text-center"
                              >
                                <span
                                  className={`flex size-[4.25rem] items-center justify-center rounded-full transition-transform group-active:scale-95 ${toneFor(item.name)}`}
                                >
                                  <CategoryIcon name={item.name} className="size-7" strokeWidth={1.75} />
                                </span>
                                <span className="line-clamp-2 text-[11.5px] font-medium leading-tight">{item.name}</span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </section>
                  ) : null}

                  {shops.length > 1 ? (
                    <section>
                      <h2 className="mb-3 font-[family-name:var(--font-display)] text-[18px] font-bold">Shops on VentraPOS</h2>
                      <ul className="-mx-3 flex snap-x gap-3 overflow-x-auto px-3 pb-1 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0 [&::-webkit-scrollbar]:hidden">
                        {shops.slice(0, 12).map((shop) => (
                          <li key={shop.id} className="w-[13.5rem] shrink-0 snap-start">
                            <button
                              type="button"
                              onClick={() => {
                                setShopId(shop.id);
                                setCategory("All");
                                goTop();
                              }}
                              className="flex w-full items-center gap-3 rounded-2xl bg-[#f4f6f5] p-3 text-left transition-colors hover:bg-[#ebf0ed] dark:bg-white/5 dark:hover:bg-white/10"
                            >
                              <span
                                className={`flex size-11 shrink-0 items-center justify-center rounded-xl font-[family-name:var(--font-display)] text-[17px] font-bold ${toneFor(shop.name)}`}
                              >
                                {shop.name.charAt(0).toUpperCase()}
                              </span>
                              <span className="min-w-0">
                                <span className="block truncate text-[14px] font-semibold">{shop.name}</span>
                                <span className="block truncate text-[11.5px] text-[#6f7c76] dark:text-zinc-400">
                                  {shop.type} · {shop.place}
                                </span>
                                <span className="block text-[11.5px] font-medium text-[#006c49] dark:text-[#6ffbbe]">
                                  {shop.count} {shop.count === 1 ? "item" : "items"}
                                </span>
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ) : null}
                </>
              ) : null}

              <section>
                <h2 className="truncate font-[family-name:var(--font-display)] text-[18px] font-bold">
                  {query.trim()
                    ? `Results for “${query.trim()}”`
                    : category !== "All"
                      ? category
                      : selectedShop
                        ? selectedShop.name
                        : "All products"}
                </h2>
                <div className="sticky top-[var(--shop-header,7.5rem)] z-30 -mx-3 mb-3 bg-[#fff]/95 px-3 py-2 backdrop-blur sm:-mx-6 sm:px-6 lg:top-[calc(var(--shop-header,4.5rem)+0.5rem)] lg:mx-0 lg:rounded-2xl lg:px-0 dark:bg-[#0c0c0c]/95">
                  <div className="flex items-center gap-2">
                    <p className="mr-auto text-[13px] text-[#6f7c76] tabular-nums">
                      {loading ? "Loading…" : `${listed.length.toLocaleString()} ${listed.length === 1 ? "item" : "items"}`}
                    </p>
                    <label className="relative inline-flex h-9 items-center gap-1.5 rounded-full bg-[#f2f5f3] pl-3 pr-2 text-[13px] font-medium dark:bg-white/5">
                      <ArrowUpDown className="size-3.5 shrink-0" />
                      <span className="sr-only">Sort by</span>
                      <select
                        value={sort}
                        onChange={(event) => setSort(event.target.value as SortKey)}
                        className="appearance-none bg-transparent pr-5 outline-none"
                      >
                        {(Object.keys(SORT_LABELS) as SortKey[]).map((key) => (
                          <option key={key} value={key}>
                            {SORT_LABELS[key]}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-2 size-3.5" />
                    </label>
                    <button
                      type="button"
                      onClick={() => setFiltersOpen(true)}
                      className="relative inline-flex h-9 items-center gap-1.5 rounded-full bg-[#f2f5f3] px-3 text-[13px] font-medium lg:hidden dark:bg-white/5"
                    >
                      <SlidersHorizontal className="size-3.5" />
                      Filter
                      {activeFilters > 0 ? (
                        <span className="flex size-5 items-center justify-center rounded-full bg-[#003527] text-[10px] font-bold text-white dark:bg-[#6ffbbe] dark:text-[#003527]">
                          {activeFilters}
                        </span>
                      ) : null}
                    </button>
                  </div>
                  {activeFilters > 0 ? (
                    <div className="mt-2 flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                      {[
                        shopType !== "All" ? { label: shopType, clear: () => { setShopType("All"); setShopId("All"); setCategory("All"); } } : null,
                        selectedShop ? { label: selectedShop.name, clear: () => { setShopId("All"); setCategory("All"); } } : null,
                        category !== "All" ? { label: category, clear: () => setCategory("All") } : null,
                      ]
                        .filter((chip): chip is { label: string; clear: () => void } => Boolean(chip))
                        .map((chip) => (
                          <button
                            key={chip.label}
                            type="button"
                            onClick={chip.clear}
                            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#003527]/20 bg-[#e1f2ea] px-3 py-1 text-[12.5px] font-medium text-[#003527] dark:border-[#6ffbbe]/30 dark:bg-[#6ffbbe]/10 dark:text-[#6ffbbe]"
                          >
                            {chip.label}
                            <X className="size-3.5" />
                          </button>
                        ))}
                      <button type="button" onClick={clearFilters} className="shrink-0 px-2 text-[12.5px] font-semibold text-[#006c49] dark:text-[#6ffbbe]">
                        Clear all
                      </button>
                    </div>
                  ) : null}
                </div>

                {loading ? (
                  <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
                    {Array.from({ length: 8 }, (_, index) => (
                      <ProductCardSkeleton key={index} />
                    ))}
                  </ul>
                ) : pageItems.length === 0 ? (
                  <div className="rounded-3xl bg-[#f4f6f5] px-6 py-16 text-center dark:bg-white/5">
                    <span className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-[#fff] dark:bg-white/10">
                      <Search className="size-6 text-[#6f7c76]" />
                    </span>
                    <p className="font-semibold">
                      {query.trim() || activeFilters > 0 ? "Nothing matches that yet" : "No products in the shop yet"}
                    </p>
                    {query.trim() || activeFilters > 0 ? (
                      <>
                        <p className="mt-1 text-sm text-[#6f7c76]">Try a shorter word, or clear the filters.</p>
                        <button
                          type="button"
                          onClick={clearFilters}
                          className="mt-4 rounded-full bg-[#003527] px-5 py-2.5 text-sm font-semibold text-white dark:bg-[#6ffbbe] dark:text-[#003527]"
                        >
                          Clear search and filters
                        </button>
                      </>
                    ) : null}
                  </div>
                ) : (
                  <>
                    <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 md:grid-cols-4 xl:grid-cols-5">
                      {pageItems.map((product) => {
                        const simple = simpleCartLine(product.id);
                        return (
                          <li key={product.id}>
                            <ShopProductCard
                              product={product}
                              inCartQty={productCartQty(product.id)}
                              simpleQty={simple ? simple.qty : null}
                              justAdded={addedFlash === product.id}
                              onOpen={() => openProduct(product)}
                              onQuickAdd={() => quickAdd(product)}
                              onSetSimpleQty={(qty) => simple && setQty(simple.lineKey, qty)}
                            />
                          </li>
                        );
                      })}
                    </ul>
                    <div ref={sentinelRef} className="h-px" />
                    {hasMore ? (
                      <div className="mt-8 flex justify-center">
                        <button
                          type="button"
                          onClick={() => setShown({ key: filterKey, count: shownCount + PAGE_SIZE })}
                          className="rounded-full border border-[#d5ddd8] px-6 py-2.5 text-sm font-semibold hover:bg-[#f2f5f3] dark:border-white/15 dark:hover:bg-white/5"
                        >
                          Show more
                        </button>
                      </div>
                    ) : (
                      <p className="mt-8 text-center text-[12.5px] text-[#8a958f]">
                        You have seen all {listed.length.toLocaleString()} {listed.length === 1 ? "item" : "items"}.
                      </p>
                    )}
                  </>
                )}
              </section>
            </div>
          </div>
        ) : null}

        {step === "cart" ? (
          <div className="mx-auto w-full max-w-5xl">
            <CheckoutSteps step="cart" signedIn={signedIn} />
            <div className="flex items-baseline justify-between">
              <h1 className="font-[family-name:var(--font-display)] text-[24px] font-bold">Cart</h1>
              <div className="flex items-center gap-3">
                <span className="text-sm text-[#6f7c76]">
                  {itemCount} {itemCount === 1 ? "item" : "items"}
                </span>
                {cart.length > 0 && !confirmClear ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold text-red-700 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-500/10"
                  >
                    <Trash2 className="size-4" />
                    Clear cart
                  </button>
                ) : null}
              </div>
            </div>
            {cart.length > 0 && confirmClear ? (
              <div
                role="alertdialog"
                aria-label="Clear cart"
                className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl bg-red-50 px-4 py-3 text-[14px] text-red-900 dark:bg-red-500/10 dark:text-red-100"
              >
                <span className="min-w-0 flex-1">
                  {itemCount === 1 ? "Remove this item from your cart?" : `Remove all ${itemCount} items from your cart?`}
                </span>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="h-9 rounded-full px-4 text-[13px] font-semibold hover:bg-black/5 dark:hover:bg-white/10"
                >
                  Keep items
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCart([]);
                    setConfirmClear(false);
                  }}
                  className="h-9 rounded-full bg-red-600 px-4 text-[13px] font-semibold text-white hover:bg-red-700"
                >
                  Yes, clear cart
                </button>
              </div>
            ) : null}
            {cart.length === 0 ? (
              <div className="mt-6 rounded-3xl bg-[#f4f6f5] px-6 py-16 text-center dark:bg-white/5">
                <span className="mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-[#fff] dark:bg-white/10">
                  <ShoppingCart className="size-7 text-[#6f7c76]" />
                </span>
                <p className="font-semibold">Your cart is empty</p>
                <p className="mt-1 text-sm text-[#6f7c76]">Add something you like and it will wait here.</p>
                <button
                  type="button"
                  onClick={() => goToStep("browse")}
                  className="mt-5 rounded-full bg-[#003527] px-6 py-3 text-sm font-semibold text-white dark:bg-[#6ffbbe] dark:text-[#003527]"
                >
                  Start shopping
                </button>
              </div>
            ) : (
              <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
                <div className="space-y-4">
                  {cartShops > 1 ? (
                    <p className="flex items-start gap-2 rounded-2xl bg-[#eef6ff] px-4 py-3 text-[13px] text-[#1d4f91] dark:bg-sky-400/10 dark:text-sky-200">
                      <Store className="mt-0.5 size-4 shrink-0" />
                      Your cart has items from {cartShops} shops. Each shop gets its own order and chat.
                    </p>
                  ) : null}
                  {cartByShop.map(([shopKey, group]) => (
                    <section key={shopKey} className="overflow-hidden rounded-3xl bg-[#fff] ring-1 ring-black/[0.06] dark:bg-[#141414] dark:ring-white/10">
                      <header className="flex items-center gap-2 bg-[#f7f9f8] px-4 py-3 dark:bg-white/[0.03]">
                        <Store className="size-4 text-[#006c49] dark:text-[#6ffbbe]" />
                        <span className="text-[14px] font-semibold">{group.shopName}</span>
                        <span className="text-[12px] text-[#6f7c76]">· {group.place}</span>
                      </header>
                      <ul>
                        {group.lines.map((line) => (
                          <li key={line.lineKey} className="flex gap-3 px-4 py-4 [&+&]:border-t [&+&]:border-black/[0.05] dark:[&+&]:border-white/[0.06]">
                            <ProductThumb product={line} className="size-20 shrink-0 rounded-2xl" />
                            <div className="flex min-w-0 flex-1 flex-col">
                              <div className="flex items-start gap-2">
                                <p className="line-clamp-2 flex-1 text-[14px] font-medium leading-snug">{line.name}</p>
                                <button
                                  type="button"
                                  aria-label={`Remove ${line.name}`}
                                  onClick={() => removeLine(line.lineKey)}
                                  className="-mr-1.5 -mt-1 flex size-8 shrink-0 items-center justify-center rounded-full text-[#8a958f] hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-500/10 dark:hover:text-red-200"
                                >
                                  <Trash2 className="size-4" />
                                </button>
                              </div>
                              {line.choices.length > 0 ? (
                                <p className="mt-0.5 line-clamp-2 text-[12px] text-[#006c49] dark:text-[#6ffbbe]">
                                  {preferenceSummary(line.choices)}
                                </p>
                              ) : null}
                              <p className="mt-0.5 text-[12px] text-[#6f7c76]">{formatGhs(Number(line.unitPriceGhs))} each</p>
                              <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                                <QtyStepper
                                  qty={line.qty}
                                  max={line.sellable}
                                  label={line.name}
                                  onChange={(qty) => setQty(line.lineKey, qty)}
                                />
                                <PriceTag value={Number(line.unitPriceGhs) * line.qty} />
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ))}
                  <button
                    type="button"
                    onClick={() => goToStep("browse")}
                    className="text-[14px] font-semibold text-[#006c49] hover:underline dark:text-[#6ffbbe]"
                  >
                    ← Keep shopping
                  </button>
                </div>

                <aside className="rounded-3xl bg-[#fff] p-5 ring-1 ring-black/[0.06] lg:sticky lg:top-24 dark:bg-[#141414] dark:ring-white/10">
                  <h2 className="font-[family-name:var(--font-display)] text-[17px] font-bold">Order summary</h2>
                  <dl className="mt-4 space-y-2.5 text-[14px]">
                    <div className="flex justify-between">
                      <dt className="text-[#5b6b64] dark:text-zinc-400">Items ({itemCount})</dt>
                      <dd className="tabular-nums">{formatGhs(total)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#5b6b64] dark:text-zinc-400">Delivery</dt>
                      <dd className="text-right text-[13px] text-[#5b6b64] dark:text-zinc-400">Agreed with the shop</dd>
                    </div>
                  </dl>
                  <div className="mt-4 flex items-end justify-between border-t border-black/[0.06] pt-4 dark:border-white/10">
                    <span className="text-[15px] font-semibold">Total</span>
                    <PriceTag value={total} size="lg" />
                  </div>
                  <button
                    type="button"
                    onClick={() => goToStep(signedIn ? "pay" : "account")}
                    className="mt-5 hidden h-12 w-full rounded-full bg-[#003527] text-[15px] font-bold text-white hover:bg-[#064e3b] lg:block dark:bg-[#6ffbbe] dark:text-[#003527]"
                  >
                    Continue to checkout
                  </button>
                  <p className="mt-3 flex items-center justify-center gap-1.5 text-[12px] text-[#6f7c76]">
                    <MessageCircle className="size-3.5" /> You can chat with the shop after ordering
                  </p>
                </aside>
              </div>
            )}
          </div>
        ) : null}

        {step === "account" ? (
          <div className="mx-auto w-full max-w-md">
            <CheckoutSteps step="account" signedIn={signedIn} />
            <section className="rounded-3xl bg-[#fff] p-6 ring-1 ring-black/[0.06] dark:bg-[#141414] dark:ring-white/10">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-[#e1f2ea] text-[#006c49] dark:bg-[#6ffbbe]/15 dark:text-[#6ffbbe]">
                <User className="size-6" />
              </span>
              <h1 className="mt-4 font-[family-name:var(--font-display)] text-[22px] font-bold">Sign in to check out</h1>
              <p className="mt-2 text-[14px] leading-relaxed text-[#5b6b64] dark:text-zinc-300">
                Customer accounts use your phone number, region and a password. Your cart stays right here while you sign in.
              </p>
              <Link
                href="/login?as=customer&next=/shop"
                className="mt-6 flex h-12 items-center justify-center rounded-full bg-[#003527] text-[15px] font-bold text-white dark:bg-[#6ffbbe] dark:text-[#003527]"
              >
                Sign in
              </Link>
              <Link
                href="/login?as=customer&create=1&next=/shop"
                className="mt-3 flex h-12 items-center justify-center rounded-full border border-[#d5ddd8] text-[15px] font-semibold dark:border-white/15"
              >
                Create a customer account
              </Link>
            </section>
          </div>
        ) : null}

        {step === "pay" ? (
          <div className="mx-auto w-full max-w-md">
            <CheckoutSteps step="pay" signedIn={signedIn} />
            <section className="rounded-3xl bg-[#fff] p-5 ring-1 ring-black/[0.06] dark:bg-[#141414] dark:ring-white/10">
              <h1 className="font-[family-name:var(--font-display)] text-[22px] font-bold">How will you pay?</h1>
              <p className="mt-1 flex items-center gap-1.5 text-[13px] text-[#5b6b64] dark:text-zinc-400">
                <MapPin className="size-3.5" />
                Ordering as {shopper?.phone} in {shopper?.region}
              </p>
              <div className="mt-4 space-y-2.5" role="radiogroup" aria-label="Payment method">
                {(
                  [
                    ["delivery", "Pay on delivery", "Pay the shop when your order arrives or you pick it up.", Banknote],
                    ["momo", "Mobile Money", "MTN MoMo, Telecel Cash or AirtelTigo Money. The shop confirms payment with you.", Smartphone],
                  ] as const
                ).map(([id, label, hint, Icon]) => {
                  const on = payment === id;
                  return (
                    <label
                      key={id}
                      className={`flex cursor-pointer items-start gap-3 rounded-2xl p-4 transition-colors ${
                        on
                          ? "bg-[#e1f2ea] ring-2 ring-[#006c49] dark:bg-[#6ffbbe]/10 dark:ring-[#6ffbbe]"
                          : "bg-[#f4f6f5] ring-1 ring-transparent hover:ring-black/10 dark:bg-white/5"
                      }`}
                    >
                      <input type="radio" name="payment" className="sr-only" checked={on} onChange={() => setPayment(id)} />
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#fff] text-[#006c49] dark:bg-white/10 dark:text-[#6ffbbe]">
                        <Icon className="size-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-semibold">{label}</span>
                        <span className="mt-0.5 block text-[12.5px] leading-snug text-[#5b6b64] dark:text-zinc-400">{hint}</span>
                      </span>
                      <span
                        className={`mt-1 flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${
                          on ? "border-[#006c49] dark:border-[#6ffbbe]" : "border-[#b8c4be]"
                        }`}
                      >
                        {on ? <span className="size-2.5 rounded-full bg-[#006c49] dark:bg-[#6ffbbe]" /> : null}
                      </span>
                    </label>
                  );
                })}
              </div>
              <div className="mt-5 flex items-end justify-between border-t border-black/[0.06] pt-4 dark:border-white/10">
                <span className="text-[15px] font-semibold">
                  Total · {itemCount} {itemCount === 1 ? "item" : "items"}
                </span>
                <PriceTag value={total} size="lg" />
              </div>
              <button
                type="button"
                disabled={busy || cart.length === 0}
                onClick={placeOrder}
                className="mt-5 h-12 w-full rounded-full bg-[#003527] text-[15px] font-bold text-white disabled:opacity-50 dark:bg-[#6ffbbe] dark:text-[#003527]"
              >
                {busy ? "Placing order…" : "Place order"}
              </button>
            </section>
          </div>
        ) : null}

        {step === "saved" ? (
          <section className="mx-auto w-full max-w-md rounded-3xl bg-[#fff] p-5 ring-1 ring-black/[0.06] dark:bg-[#141414] dark:ring-white/10">
            <span className="flex size-12 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
              <CircleCheck className="size-7" />
            </span>
            <h1 className="mt-3 font-[family-name:var(--font-display)] text-[22px] font-bold">Order saved</h1>
            <p className="mt-1 text-sm text-[#5b6b64] dark:text-zinc-400">
              You&apos;re offline, so your order is saved on this device. It will be sent to the shop by itself as soon as
              you&apos;re back online, and you can then chat with them about delivery and payment.
            </p>
            <button
              type="button"
              onClick={() => goToStep("browse")}
              className="mt-5 h-11 w-full rounded-full bg-[#003527] text-sm font-semibold text-white dark:bg-[#6ffbbe] dark:text-[#003527]"
            >
              Back to the shop
            </button>
          </section>
        ) : null}

        {step === "done" ? (
          <section className="mx-auto grid w-full max-w-5xl gap-4 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
            <div className={`${mobileThread ? "hidden lg:block" : ""} rounded-3xl bg-[#fff] p-5 ring-1 ring-black/[0.06] dark:bg-[#141414] dark:ring-white/10`}>
              <span className="flex size-12 items-center justify-center rounded-full bg-[#e1f2ea] text-[#006c49] dark:bg-[#6ffbbe]/15 dark:text-[#6ffbbe]">
                <CircleCheck className="size-7" />
              </span>
              <h1 className="mt-3 font-[family-name:var(--font-display)] text-[22px] font-bold">Order sent</h1>
              <p className="mt-1 text-sm text-[#5b6b64] dark:text-zinc-400">
                The shop has your order. Chat with them here about delivery and payment.
              </p>
              <ul className="mt-4 space-y-2">
                {orders.map((order) => (
                  <li key={order.conversationId}>
                    <button
                      type="button"
                      onClick={() => {
                        setThreadId(order.conversationId);
                        setMobileThread(true);
                      }}
                      className={`flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left text-sm ${
                        threadId === order.conversationId ? "bg-[#e1f2ea] dark:bg-white/10" : "bg-[#f4f6f5] dark:bg-white/5"
                      }`}
                    >
                      <Store className="size-4 shrink-0 text-[#006c49] dark:text-[#6ffbbe]" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{order.shopName}</span>
                        <span className="text-xs text-[#6f7c76]">
                          {order.invoiceId}
                          {typeof order.totalGhs === "number" ? ` · ${formatGhs(order.totalGhs)}` : ""}
                        </span>
                      </span>
                      <MessageCircle className="size-4 shrink-0 text-[#6f7c76]" />
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => goToStep("browse")}
                className="mt-5 h-11 w-full rounded-full bg-[#003527] text-sm font-semibold text-white dark:bg-[#6ffbbe] dark:text-[#003527]"
              >
                Back to the shop
              </button>
            </div>
            <div className={`${mobileThread ? "flex" : "hidden lg:flex"} h-[min(72dvh,38rem)] flex-col overflow-hidden rounded-3xl bg-[#fff] ring-1 ring-black/[0.06] dark:bg-[#141414] dark:ring-white/10`}>
              <button
                type="button"
                onClick={() => setMobileThread(false)}
                className="flex items-center gap-1 border-b border-black/[0.06] px-4 py-3 text-left text-sm font-semibold text-[#006c49] lg:hidden dark:border-white/10 dark:text-[#6ffbbe]"
              >
                <ArrowLeft className="size-4" /> Orders
              </button>
              {threadId ? (
                <OrderChat messages={threadMessages} mine="customer" onSend={sendToShop} busy={busy} />
              ) : (
                <p className="m-auto px-6 text-center text-sm text-[#6f7c76]">Choose an order to open the chat.</p>
              )}
            </div>
          </section>
        ) : null}
      </div>

      {/* Mobile: a slim cart bar above the tab bar, and a sticky checkout bar on the cart. */}
      {step === "browse" && itemCount > 0 && !picking ? (
        <div className="fixed inset-x-0 bottom-[calc(3.6rem+env(safe-area-inset-bottom))] z-[55] px-3 pb-2 lg:hidden">
          <button
            type="button"
            onClick={() => goToStep("cart")}
            className="mx-auto flex w-full max-w-lg items-center gap-3 rounded-2xl bg-[#003527] px-3 py-2.5 text-white shadow-[0_16px_40px_-16px_rgba(0,0,0,0.6)] dark:bg-[#6ffbbe] dark:text-[#003527]"
          >
            <span className="flex size-9 items-center justify-center rounded-xl bg-white/15 text-sm font-bold tabular-nums dark:bg-black/10">
              {itemCount}
            </span>
            <span className="flex-1 text-left">
              <span className="block text-[13px] font-semibold">View cart</span>
              <span className="block text-[11.5px] opacity-75">
                {cartShops} {cartShops === 1 ? "shop" : "shops"}
              </span>
            </span>
            <span className="text-[15px] font-bold tabular-nums">{formatGhs(total)}</span>
            <ChevronRight className="size-5" />
          </button>
        </div>
      ) : null}

      {step === "cart" && cart.length > 0 ? (
        <div
          className="fixed inset-x-0 bottom-[calc(3.6rem+env(safe-area-inset-bottom))] z-[55] border-t border-black/[0.06] bg-white/95 px-4 py-3 backdrop-blur-xl lg:hidden dark:border-white/10 dark:bg-[#0f0f0f]/95"
        >
          <div className="mx-auto flex max-w-lg items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[11.5px] text-[#6f7c76]">Total</p>
              <PriceTag value={total} />
            </div>
            <button
              type="button"
              onClick={() => goToStep(signedIn ? "pay" : "account")}
              className="h-12 flex-1 rounded-full bg-[#003527] text-[15px] font-bold text-white dark:bg-[#6ffbbe] dark:text-[#003527]"
            >
              Checkout
            </button>
          </div>
        </div>
      ) : null}

      {step === "browse" || step === "cart" ? (
        <ShopBottomNav
          active={step === "cart" ? "cart" : filtersOpen ? "categories" : "home"}
          itemCount={itemCount}
          signedIn={signedIn}
          onHome={() => {
            if (step === "browse") {
              clearFilters();
              window.scrollTo({ top: 0, behavior: "smooth" });
            } else goToStep("browse");
          }}
          onCategories={() => {
            if (step !== "browse") goToStep("browse");
            setFiltersOpen(true);
          }}
          onCart={() => goToStep("cart")}
        />
      ) : null}

      {/* Mobile filter sheet */}
      {filtersOpen ? (
        <div className="fixed inset-0 z-[90] flex items-end lg:hidden">
          <button type="button" aria-label="Close filters" className="absolute inset-0 bg-black/45" onClick={() => setFiltersOpen(false)} />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="filter-title"
            className="relative flex max-h-[88dvh] w-full flex-col rounded-t-[1.75rem] bg-[#fff] shadow-2xl dark:bg-[#141414]"
          >
            <div className="flex justify-center pt-2.5">
              <span className="h-1 w-10 rounded-full bg-black/15 dark:bg-white/20" />
            </div>
            <div className="flex items-center justify-between px-4 py-3">
              <h2 id="filter-title" className="font-[family-name:var(--font-display)] text-[18px] font-bold">
                Browse
              </h2>
              <SheetCloseButton onClick={() => setFiltersOpen(false)} label="Close filters" />
            </div>
            {filterPanel}
            <div className="flex gap-2 border-t border-black/[0.06] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] dark:border-white/10">
              <button type="button" onClick={clearFilters} className="h-12 flex-1 rounded-full border border-[#d5ddd8] text-sm font-semibold dark:border-white/15">
                Clear
              </button>
              <button
                type="button"
                onClick={() => {
                  setFiltersOpen(false);
                  goTop();
                }}
                className="h-12 flex-[2] rounded-full bg-[#003527] text-sm font-bold text-white dark:bg-[#6ffbbe] dark:text-[#003527]"
              >
                Show {listed.length.toLocaleString()} {listed.length === 1 ? "item" : "items"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Product sheet: photo, price, options and quantity. Bottom sheet on phones, dialog on desktop. */}
      {picking ? (
        <div className="fixed inset-0 z-[95] flex items-end justify-center lg:items-center lg:p-6">
          <button type="button" aria-label="Close" className="absolute inset-0 bg-black/50" onClick={() => setPicking(null)} />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-title"
            className="relative flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[1.75rem] bg-[#fff] text-[#14261e] shadow-2xl lg:max-w-3xl lg:flex-row lg:rounded-3xl dark:bg-[#141414] dark:text-zinc-100"
          >
            <div className="relative shrink-0 lg:w-[45%]">
              <ProductThumb product={picking} className="aspect-[4/3] w-full lg:aspect-auto lg:h-full lg:min-h-[24rem]" />
              <div className="absolute right-3 top-3">
                <SheetCloseButton onClick={() => setPicking(null)} label="Close" />
              </div>
              <div className="absolute inset-x-0 top-2 flex justify-center lg:hidden">
                <span className="h-1 w-10 rounded-full bg-white/80 shadow" />
              </div>
            </div>
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-5">
                <div>
                  <p className="flex items-center gap-1.5 text-[12px] font-medium text-[#006c49] dark:text-[#6ffbbe]">
                    <Store className="size-3.5" />
                    {picking.shopName} · {picking.place || picking.region}
                  </p>
                  <h2 id="product-title" className="mt-1.5 font-[family-name:var(--font-display)] text-[20px] font-bold leading-snug">
                    {picking.name}
                  </h2>
                  <div className="mt-2 flex items-center gap-3">
                    <PriceTag value={Number(picking.priceGhs)} size="lg" />
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11.5px] font-semibold ${
                        picking.sellable <= LOW_STOCK
                          ? "bg-[#fff4e0] text-[#b25e00] dark:bg-amber-400/10 dark:text-amber-300"
                          : "bg-[#e1f2ea] text-[#006c49] dark:bg-[#6ffbbe]/10 dark:text-[#6ffbbe]"
                      }`}
                    >
                      {picking.sellable <= LOW_STOCK ? `Only ${picking.sellable} left` : "In stock"}
                    </span>
                  </div>
                  <p className="mt-2 text-[12.5px] text-[#6f7c76]">{picking.categoryName}</p>
                </div>

                {pickingGroups.map((group) => (
                  <fieldset key={group.label}>
                    <legend className="mb-2 flex w-full items-center justify-between text-[14px] font-semibold">
                      {group.label}
                      {picked[group.label] ? (
                        <span className="text-[12.5px] font-medium text-[#6f7c76]">{picked[group.label]}</span>
                      ) : (
                        <span className="text-[11.5px] font-medium text-[#b25e00] dark:text-amber-300">Required</span>
                      )}
                    </legend>
                    <div className="flex flex-wrap gap-2">
                      {group.options.map((option) => {
                        const selected = picked[group.label] === option.label;
                        return (
                          <button
                            key={option.label}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => {
                              const next = { ...picked, [group.label]: option.label };
                              setPicked(next);
                              setPickQty((current) => Math.min(current, pickLimit(picking, next)));
                            }}
                            className={`rounded-xl px-3.5 py-2 text-[13.5px] font-medium transition-colors ${
                              selected
                                ? "bg-[#003527] text-white ring-2 ring-[#003527] dark:bg-[#6ffbbe] dark:text-[#003527] dark:ring-[#6ffbbe]"
                                : "bg-[#fff] ring-1 ring-[#d5ddd8] hover:ring-[#003527] dark:bg-white/5 dark:ring-white/15"
                            }`}
                          >
                            {option.label}
                            {option.priceGhs ? <span className="ml-1 opacity-70">{formatGhs(Number(option.priceGhs))}</span> : null}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                ))}

                <label className="block">
                  <span className="mb-2 block text-[14px] font-semibold">
                    Note for the shop <span className="font-normal text-[#6f7c76]">(optional)</span>
                  </span>
                  <textarea
                    value={pickNote}
                    onChange={(event) => setPickNote(event.target.value.slice(0, 180))}
                    rows={2}
                    placeholder="Size, colour, flavour, or anything else"
                    className="w-full resize-none rounded-2xl bg-[#f4f6f5] px-3.5 py-3 text-base outline-none placeholder:text-[#8a958f] focus:ring-2 focus:ring-[#006c49]/40 dark:bg-white/5 sm:text-sm"
                  />
                </label>
              </div>
              <div className="flex items-center gap-3 border-t border-black/[0.06] px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] dark:border-white/10">
                <QtyStepper
                  qty={pickQty}
                  max={pickLimit(picking, picked)}
                  label="quantity"
                  size="md"
                  onChange={(next) => setPickQty(Math.max(1, next))}
                />
                <button
                  type="button"
                  disabled={!pickingReady}
                  onClick={confirmPick}
                  className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#ffc220] text-[15px] font-bold text-[#14261e] transition hover:bg-[#ffb700] disabled:opacity-45"
                >
                  <ShoppingCart className="size-[18px]" />
                  {pickingReady ? `Add · ${formatGhs(Number(pickingPrice(picking, pickingGroups, picked)) * pickQty)}` : "Choose options"}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Price for the current option picks: the last picked option with its own price wins, like commitAdd. */
function pickingPrice(
  product: Listing,
  groups: ReturnType<typeof preferenceGroups>,
  picked: Record<string, string>,
) {
  let price = product.priceGhs;
  for (const group of groups) {
    const option = group.options.find((item) => item.label === picked[group.label]);
    if (option?.priceGhs) price = option.priceGhs;
  }
  return price;
}
