"use client";

import { createElement, useEffect, useRef, useState, type ComponentType } from "react";
import Link from "next/link";
import {
  Apple,
  Baby,
  Book,
  Check,
  CupSoda,
  Dumbbell,
  Gem,
  House,
  Laptop,
  LayoutGrid,
  MessageCircle,
  Minus,
  PawPrint,
  Pill,
  Plus,
  Shirt,
  ShieldCheck,
  ShoppingBasket,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Store,
  Tag,
  Truck,
  User,
  UtensilsCrossed,
  Wrench,
  X,
} from "lucide-react";
import { CatalogProductImage } from "@/app/components/dashboard/products/catalog-product-image";
import { preferenceGroups } from "@/app/shop/shop-preferences";
import { LOW_STOCK, type Listing } from "@/app/shop/shop-types";

type IconType = ComponentType<{ className?: string; strokeWidth?: number }>;

const CATEGORY_ICONS: [RegExp, IconType][] = [
  [/pharm|drug|medic|health|vitamin|pill|clinic/i, Pill],
  [/drink|beverage|juice|water|soda|wine|beer|malt/i, CupSoda],
  [/food|meal|kitchen|restaurant|snack|fast/i, UtensilsCrossed],
  [/fruit|vegetable|produce|fresh/i, Apple],
  [/grocer|provision|supermarket|pantry|cereal/i, ShoppingBasket],
  [/fashion|cloth|wear|apparel|shoe|dress|shirt/i, Shirt],
  [/phone|mobile|gadget/i, Smartphone],
  [/electr|computer|laptop|tech|appliance/i, Laptop],
  [/beauty|cosmetic|hair|skin|perfume|salon/i, Sparkles],
  [/baby|kid|child|toy/i, Baby],
  [/home|house|furnit|decor|kitchenware/i, House],
  [/hardware|tool|build|auto|spare/i, Wrench],
  [/book|station|school|office/i, Book],
  [/sport|fitness|gym/i, Dumbbell],
  [/pet|animal|vet/i, PawPrint],
  [/jewel|watch|access/i, Gem],
];

export function categoryIcon(name: string): IconType {
  for (const [pattern, icon] of CATEGORY_ICONS) if (pattern.test(name)) return icon;
  return Tag;
}

export function CategoryIcon({ name, className, strokeWidth }: { name: string; className?: string; strokeWidth?: number }) {
  return createElement(categoryIcon(name), { className, strokeWidth });
}

/** Soft tile colours for category bubbles, picked by name so they stay stable. */
const TILE_TONES = [
  "bg-[#e7f4ee] text-[#006c49] dark:bg-[#6ffbbe]/10 dark:text-[#6ffbbe]",
  "bg-[#fff4e0] text-[#b25e00] dark:bg-amber-400/10 dark:text-amber-300",
  "bg-[#e8f0ff] text-[#2456c9] dark:bg-sky-400/10 dark:text-sky-300",
  "bg-[#fdeaf1] text-[#b4235a] dark:bg-pink-400/10 dark:text-pink-300",
  "bg-[#f0ebff] text-[#6a3fd1] dark:bg-violet-400/10 dark:text-violet-300",
  "bg-[#e6f7f8] text-[#0b7a82] dark:bg-teal-400/10 dark:text-teal-300",
];

export function toneFor(name: string) {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return TILE_TONES[hash % TILE_TONES.length];
}

/** Big cedis, small pesewas, the way shelf labels read. */
export function PriceTag({ value, size = "md" }: { value: number; size?: "md" | "lg" }) {
  const [whole, cents] = value.toFixed(2).split(".");
  const big = size === "lg" ? "text-[28px]" : "text-[19px]";
  const small = size === "lg" ? "text-[14px]" : "text-[11px]";
  return (
    <span className="inline-flex items-start font-[family-name:var(--font-display)] font-bold leading-none tracking-tight text-[#14261e] tabular-nums dark:text-white">
      <span className={`${small} mt-[0.15em] mr-0.5 font-semibold`}>GH₵</span>
      <span className={big}>{Number(whole).toLocaleString("en-GH")}</span>
      <span className={`${small} mt-[0.15em] font-semibold`}>.{cents}</span>
    </span>
  );
}

export function QtyStepper({
  qty,
  max,
  onChange,
  label,
  size = "sm",
}: {
  qty: number;
  max: number;
  onChange: (next: number) => void;
  label: string;
  size?: "sm" | "md";
}) {
  const box = size === "md" ? "size-11" : "size-9";
  return (
    <div
      className="flex items-center rounded-full bg-[#003527] text-white shadow-[0_8px_20px_-10px_rgba(0,53,39,0.8)] dark:bg-[#6ffbbe] dark:text-[#003527]"
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        aria-label={`Decrease ${label}`}
        onClick={() => onChange(qty - 1)}
        className={`flex ${box} items-center justify-center rounded-full active:bg-white/15`}
      >
        <Minus className="size-4" strokeWidth={2.5} />
      </button>
      <span className="min-w-6 text-center text-[14px] font-bold tabular-nums" aria-live="polite">
        {qty}
      </span>
      <button
        type="button"
        aria-label={`Increase ${label}`}
        disabled={qty >= max}
        onClick={() => onChange(Math.min(qty + 1, max))}
        className={`flex ${box} items-center justify-center rounded-full active:bg-white/15 disabled:opacity-35`}
      >
        <Plus className="size-4" strokeWidth={2.5} />
      </button>
    </div>
  );
}

export function ProductThumb({ product, className = "" }: { product: Listing; className?: string }) {
  return (
    <div className={`relative overflow-hidden bg-[#f4f5f4] dark:bg-[#1b1b1b] ${className}`}>
      {product.imageSrc ? (
        <CatalogProductImage
          src={product.imageSrc}
          alt=""
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-[#a7b3ad] dark:text-white/25">
          <CategoryIcon name={product.categoryName} className="size-1/3 max-h-12 max-w-12" strokeWidth={1.5} />
        </div>
      )}
    </div>
  );
}

export function ShopProductCard({
  product,
  inCartQty,
  simpleQty,
  justAdded,
  onOpen,
  onQuickAdd,
  onSetSimpleQty,
}: {
  product: Listing;
  /** All lines of this product in the cart, any options. */
  inCartQty: number;
  /** Qty of the plain line (no options), or null when there is none. */
  simpleQty: number | null;
  justAdded: boolean;
  onOpen: () => void;
  onQuickAdd: () => void;
  onSetSimpleQty: (qty: number) => void;
}) {
  const hasOptions = preferenceGroups(product).length > 0;
  const low = product.sellable > 0 && product.sellable <= LOW_STOCK;

  return (
    <article className="group relative flex h-full flex-col">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`View ${product.name}`}
        className="absolute inset-0 z-0 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#006c49]"
      />
      <div className="pointer-events-none relative">
        <ProductThumb
          product={product}
          className="aspect-square rounded-2xl ring-1 ring-black/[0.04] transition-transform duration-300 group-hover:scale-[1.015] dark:ring-white/[0.06]"
        />
        {inCartQty > 0 && simpleQty === null ? (
          <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-[#003527] px-2 py-0.5 text-[11px] font-bold text-white tabular-nums dark:bg-[#6ffbbe] dark:text-[#003527]">
            <ShoppingCart className="size-3" strokeWidth={2.5} />
            {inCartQty}
          </span>
        ) : null}
        {low ? (
          <span className="absolute bottom-2 left-2 rounded-md bg-white/95 px-1.5 py-0.5 text-[10px] font-semibold text-[#b25e00] shadow-sm dark:bg-black/70 dark:text-amber-300">
            Only {product.sellable} left
          </span>
        ) : null}
      </div>

      <div className="pointer-events-none relative z-[1] -mt-6 flex justify-end pr-2">
        {simpleQty !== null ? (
          <span className="pointer-events-auto">
            <QtyStepper
              qty={simpleQty}
              max={product.sellable}
              label={product.name}
              onChange={onSetSimpleQty}
            />
          </span>
        ) : (
          <button
            type="button"
            onClick={hasOptions ? onOpen : onQuickAdd}
            aria-label={hasOptions ? `Choose options for ${product.name}` : `Add ${product.name} to cart`}
            className={`pointer-events-auto inline-flex h-9 items-center gap-1 rounded-full px-3 text-[13px] font-bold shadow-[0_8px_20px_-10px_rgba(0,53,39,0.8)] transition active:scale-95 ${
              justAdded
                ? "bg-[#006c49] text-white dark:bg-[#6ffbbe] dark:text-[#003527]"
                : "bg-[#003527] text-white hover:bg-[#064e3b] dark:bg-[#6ffbbe] dark:text-[#003527]"
            }`}
          >
            {justAdded ? <Check className="size-4" strokeWidth={2.5} /> : <Plus className="size-4" strokeWidth={2.5} />}
            {justAdded ? "Added" : hasOptions ? "Options" : "Add"}
          </button>
        )}
      </div>

      <div className="pointer-events-none relative mt-1.5 flex flex-1 flex-col px-0.5">
        <PriceTag value={Number(product.priceGhs)} />
        <h3 className="mt-1 line-clamp-2 text-[13px] leading-snug text-[#1c2622] dark:text-zinc-200">
          {product.name}
        </h3>
        <p className="mt-1 flex items-center gap-1 truncate text-[11px] text-[#6f7c76] dark:text-zinc-400">
          <Store className="size-3 shrink-0" />
          <span className="truncate">
            {product.shopName}
            {product.place || product.region ? ` · ${product.place || product.region}` : ""}
          </span>
        </p>
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <li aria-hidden>
      <div className="aspect-square animate-pulse rounded-2xl bg-[#eef1ef] dark:bg-white/10" />
      <div className="mt-3 h-5 w-1/2 animate-pulse rounded-full bg-[#eef1ef] dark:bg-white/10" />
      <div className="mt-2 h-3.5 w-full animate-pulse rounded-full bg-[#eef1ef] dark:bg-white/10" />
      <div className="mt-1.5 h-3 w-2/3 animate-pulse rounded-full bg-[#eef1ef] dark:bg-white/10" />
    </li>
  );
}

const SLIDES = [
  {
    eyebrow: "Shop local",
    title: "Stores near you, in one place",
    body: "Supermarkets, pharmacies, kitchens and boutiques across Ghana.",
    icon: Store,
    tone: "from-[#003527] to-[#0b6b4c]",
  },
  {
    eyebrow: "Pay your way",
    title: "Mobile Money or pay on delivery",
    body: "MTN MoMo, Telecel Cash, AirtelTigo Money, or cash when it arrives.",
    icon: Truck,
    tone: "from-[#0d3b66] to-[#1f6fb2]",
  },
  {
    eyebrow: "Stay in touch",
    title: "Chat with the shop after you order",
    body: "Every order opens a chat, so you always know where it is.",
    icon: MessageCircle,
    tone: "from-[#5a2a82] to-[#8a4fc4]",
  },
] as const;

export function HeroCarousel() {
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const timer = window.setInterval(() => {
      const width = track.clientWidth;
      const next = (Math.round(track.scrollLeft / width) + 1) % SLIDES.length;
      track.scrollTo({ left: next * width, behavior: "smooth" });
    }, 5500);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section aria-label="Highlights" className="relative">
      <div
        ref={trackRef}
        onScroll={(event) => {
          const el = event.currentTarget;
          setActive(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
        }}
        className="flex snap-x snap-mandatory overflow-x-auto rounded-3xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {SLIDES.map((slide) => {
          const Icon = slide.icon;
          return (
            <div
              key={slide.title}
              className={`relative flex min-h-[9.5rem] w-full shrink-0 snap-center items-center overflow-hidden bg-gradient-to-br ${slide.tone} px-5 py-5 text-white sm:min-h-[11rem] sm:px-8`}
            >
              <div className="relative z-10 max-w-[16rem] sm:max-w-md">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/70">{slide.eyebrow}</p>
                <h2 className="mt-1.5 font-[family-name:var(--font-display)] text-[20px] font-bold leading-tight sm:text-[26px]">
                  {slide.title}
                </h2>
                <p className="mt-1.5 text-[12.5px] leading-snug text-white/80 sm:text-sm">{slide.body}</p>
              </div>
              <Icon
                className="absolute -right-4 bottom-[-1.25rem] size-36 text-white/10 sm:right-6 sm:size-44"
                strokeWidth={1.25}
              />
            </div>
          );
        })}
      </div>
      <div className="absolute bottom-3 left-5 flex gap-1.5 sm:left-8">
        {SLIDES.map((slide, index) => (
          <span
            key={slide.title}
            className={`h-1.5 rounded-full transition-all ${index === active ? "w-5 bg-[#fff]" : "w-1.5 bg-white/45"}`}
          />
        ))}
      </div>
    </section>
  );
}

export function TrustStrip() {
  const items = [
    { icon: ShieldCheck, label: "Real local shops" },
    { icon: Truck, label: "Delivery or pickup" },
    { icon: MessageCircle, label: "Chat on every order" },
  ];
  return (
    <ul className="flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {items.map(({ icon: Icon, label }) => (
        <li
          key={label}
          className="flex shrink-0 items-center gap-1.5 rounded-full bg-[#f2f5f3] px-3 py-1.5 text-[12px] font-medium text-[#3d5248] dark:bg-white/5 dark:text-zinc-300"
        >
          <Icon className="size-3.5 text-[#006c49] dark:text-[#6ffbbe]" />
          {label}
        </li>
      ))}
    </ul>
  );
}

export function ShopBottomNav({
  active,
  itemCount,
  signedIn,
  onHome,
  onCategories,
  onCart,
}: {
  active: "home" | "categories" | "cart";
  itemCount: number;
  signedIn: boolean;
  onHome: () => void;
  onCategories: () => void;
  onCart: () => void;
}) {
  const itemClass = (on: boolean) =>
    `relative flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[10.5px] font-semibold ${
      on ? "text-[#003527] dark:text-[#6ffbbe]" : "text-[#6f7c76] dark:text-zinc-400"
    }`;
  const pill = (on: boolean) =>
    `flex h-7 w-12 items-center justify-center rounded-full transition-colors ${on ? "bg-[#e1f2ea] dark:bg-[#6ffbbe]/15" : ""}`;

  return (
    <nav
      aria-label="Shop"
      className="fixed inset-x-0 bottom-0 z-[60] border-t border-black/[0.06] bg-white/95 backdrop-blur-xl lg:hidden dark:border-white/10 dark:bg-[#0f0f0f]/95"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="mx-auto flex max-w-lg">
        <button type="button" onClick={onHome} className={itemClass(active === "home")} aria-current={active === "home" ? "page" : undefined}>
          <span className={pill(active === "home")}>
            <Store className="size-5" strokeWidth={active === "home" ? 2.4 : 2} />
          </span>
          Shop
        </button>
        <button type="button" onClick={onCategories} className={itemClass(active === "categories")}>
          <span className={pill(active === "categories")}>
            <LayoutGrid className="size-5" strokeWidth={active === "categories" ? 2.4 : 2} />
          </span>
          Browse
        </button>
        <button type="button" onClick={onCart} className={itemClass(active === "cart")} aria-current={active === "cart" ? "page" : undefined}>
          <span className={pill(active === "cart")}>
            <ShoppingCart className="size-5" strokeWidth={active === "cart" ? 2.4 : 2} />
          </span>
          {itemCount > 0 ? (
            <span className="absolute left-1/2 top-1 ml-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#e5484d] px-1 text-[10px] font-bold text-white tabular-nums">
              {itemCount > 99 ? "99+" : itemCount}
            </span>
          ) : null}
          Cart
        </button>
        <Link
          href={signedIn ? "/customer" : "/login?as=customer&next=/shop"}
          className={itemClass(false)}
        >
          <span className={pill(false)}>
            <User className="size-5" />
          </span>
          {signedIn ? "Account" : "Sign in"}
        </Link>
      </div>
    </nav>
  );
}

export function SheetCloseButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex size-9 shrink-0 items-center justify-center rounded-full bg-black/5 text-[#1c2622] hover:bg-black/10 dark:bg-white/10 dark:text-white"
    >
      <X className="size-4" />
    </button>
  );
}

