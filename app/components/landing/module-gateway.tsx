import Image from "next/image";
import Link from "next/link";
import { Home, LayoutGrid, LogIn, Store, Tags, UserPlus } from "lucide-react";
import { BrandMark } from "@/app/components/brand-mark";
import { ThemeToggle } from "@/app/components/theme-toggle";
import {
  GATEWAY_NAV,
  NAVIGATOR_GROUPS,
  NAVIGATOR_OPERATIONS,
  NAVIGATOR_QUICK_ACTIONS,
  gatewayDestination,
  type NavigatorGroup,
  type NavigatorTile,
} from "./module-gateway-config";
import { NAVIGATOR_PICTOGRAMS } from "./navigator-pictograms";
import { NavigatorMenubar } from "./navigator-menubar";
import { DownloadAppButton } from "./download-app-button";
import { NavigatorOverlayHost } from "@/app/components/navigator/navigator-overlay";
import {
  FeaturesIcon,
  HomepageIcon,
  MODULE_PICTOGRAMS,
  PricesIcon,
} from "./module-gateway-icons";

/** Zuri mascot art, the same file as COPILOT_MASCOT_SRC in the dashboard copilot. */
const ZURI_MASCOT_SRC = "/3d%20fab.png";

const NAV_ICONS = {
  prices: PricesIcon,
  features: FeaturesIcon,
  homepage: HomepageIcon,
} as const;

/** VentraPOS palette: white panels, neutral borders, one brand colour per section. */
const PANEL = "border-[#e5e5e5] bg-white dark:border-white/[0.08] dark:bg-white/[0.03]";

const TONES: Record<NavigatorGroup["tone"], { strip: string; panel: string }> = {
  green: { strip: "bg-[#0b7a52] dark:bg-[#0b5c3e]", panel: PANEL },
  amber: { strip: "bg-[#b86b0b] dark:bg-[#8a5208]", panel: PANEL },
  blue: { strip: "bg-[#2563d4] dark:bg-[#1d4ba3]", panel: PANEL },
  violet: { strip: "bg-[#6b4bd1] dark:bg-[#5239a6]", panel: PANEL },
};

/**
 * Tile geometry, shared by tiles and arrows. --icon scales with screen height so
 * the whole Navigator fits one screen; --content is icon + gap + one label line.
 */
const TILE_VARS =
  "[--icon:clamp(2.4rem,6.2vh,4.25rem)] [--content:calc(var(--icon)+1.55rem)]";

function Tile({
  tile,
  isAuthenticated,
}: {
  tile: NavigatorTile;
  isAuthenticated: boolean;
}) {
  const Icon = NAVIGATOR_PICTOGRAMS[tile.icon];
  const href = gatewayDestination(tile.href, "account", isAuthenticated);

  return (
    <div className="relative flex min-h-0 min-w-0 items-center justify-center">
      {tile.arrowRight ? (
        <span
          aria-hidden
          className="pointer-events-none absolute h-[2px] -translate-y-1/2 bg-[#525252] dark:bg-[#d4d4d4]"
          style={{
            top: "calc(50% - var(--content) / 2 + var(--icon) / 2)",
            left: "calc(50% + var(--icon) / 2 + 10px)",
            width: "calc(100% - var(--icon) - 20px)",
          }}
        >
          <span className="absolute -right-1 top-1/2 size-0 -translate-y-1/2 border-y-[5px] border-l-[8px] border-y-transparent border-l-[#525252] dark:border-l-[#d4d4d4]" />
        </span>
      ) : null}
      {tile.arrowDown ? (
        <span
          aria-hidden
          className="pointer-events-none absolute left-1/2 w-0 -translate-x-1/2 border-l-2 border-dashed border-[#525252] dark:border-[#d4d4d4]"
          style={{
            top: "calc(50% + var(--content) / 2 + 4px)",
            bottom: "calc(var(--content) / 2 - 50% + 8px)",
          }}
        >
          <span className="absolute -bottom-1 left-1/2 size-0 -translate-x-[calc(50%+1px)] border-x-[5px] border-t-[7px] border-x-transparent border-t-[#525252] dark:border-t-[#d4d4d4]" />
        </span>
      ) : null}
      <Link
        href={href}
        className="group relative z-10 flex max-w-full flex-col items-center gap-1.5 rounded-lg px-1 outline-none focus-visible:ring-2 focus-visible:ring-[#006c49] dark:focus-visible:ring-[#6ffbbe]"
      >
        <span className="flex size-[var(--icon)] items-center justify-center transition-transform group-hover:-translate-y-0.5 group-hover:scale-105">
          <Icon className="size-full drop-shadow-[0_1px_1px_rgba(0,0,0,0.15)]" />
        </span>
        <span className="max-w-full truncate text-[12px] font-medium leading-4 text-foreground group-hover:text-[#006c49] group-hover:underline dark:group-hover:text-[#6ffbbe] xl:text-[13px]">
          {tile.label}
        </span>
      </Link>
    </div>
  );
}

function Group({
  group,
  isAuthenticated,
}: {
  group: NavigatorGroup;
  isAuthenticated: boolean;
}) {
  const tone = TONES[group.tone];
  return (
    <section
      aria-label={group.label}
      className={`flex min-h-0 overflow-hidden rounded-xl border ${tone.panel}`}
    >
      <h2
        className={`flex w-7 shrink-0 items-center justify-center ${tone.strip} text-[11px] font-semibold tracking-wide text-white [writing-mode:vertical-rl] rotate-180`}
      >
        {group.label}
      </h2>
      <div
        className="grid min-h-0 flex-1 px-2"
        style={{ gridTemplateRows: `repeat(${group.rows.length}, minmax(0, 1fr))` }}
      >
        {group.rows.map((row, i) => (
          <div key={i} className="grid min-h-0 grid-cols-4">
            {row.map((tile) => (
              <Tile key={tile.id} tile={tile} isAuthenticated={isAuthenticated} />
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

function Operations({ isAuthenticated }: { isAuthenticated: boolean }) {
  return (
    <section
      aria-label="Operations"
      className={`flex min-h-0 overflow-hidden rounded-xl border ${PANEL}`}
    >
      <div className="grid min-h-0 flex-1 grid-rows-6">
        {NAVIGATOR_OPERATIONS.map((op) => {
          const Icon = MODULE_PICTOGRAMS[op.id];
          return (
            <Link
              key={op.id}
              href={gatewayDestination(op.href, op.access, isAuthenticated)}
              className="group flex min-h-0 flex-col items-center justify-center gap-0.5 px-1 text-center"
            >
              <Icon className="size-[clamp(2.4rem,6.2vh,4rem)] transition-transform group-hover:-translate-y-0.5 group-hover:scale-105" />
              <span className="max-w-full truncate text-[12px] font-medium leading-4 group-hover:text-[#006c49] group-hover:underline dark:group-hover:text-[#6ffbbe] xl:text-[13px]">
                {op.label}
              </span>
            </Link>
          );
        })}
      </div>
      <h2 className="flex w-7 shrink-0 items-center justify-center bg-[#003527] text-[11px] font-semibold tracking-wide text-white [writing-mode:vertical-rl] dark:bg-[#262626]">
        Operations
      </h2>
    </section>
  );
}

export function TopBar({ isAuthenticated }: { isAuthenticated: boolean }) {
  const iconLink =
    "inline-flex size-9 items-center justify-center rounded-full transition-colors hover:bg-[#006c49]/10 dark:hover:bg-white/[0.08]";
  return (
    <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-[#e5e5e5] bg-white px-4 dark:border-white/[0.08] dark:bg-[#111]">
      <div className="flex items-center gap-4">
        <Link href="/" className="inline-flex items-center gap-2" aria-label="VentraPOS start page">
          <BrandMark size={26} />
          <span className="font-[family-name:var(--font-display)] text-[15px] font-semibold tracking-tight">
            VentraPOS
          </span>
        </Link>
        <span className="hidden items-center gap-1.5 rounded-md bg-[#006c49] px-2.5 py-1 text-[12px] font-semibold text-white sm:inline-flex md:hidden">
          <LayoutGrid className="size-3.5" /> Navigator
        </span>
        <NavigatorMenubar isAuthenticated={isAuthenticated} />
      </div>
      <nav className="flex items-center gap-1" aria-label="Site">
        <Link href="/pricing" title="Prices" aria-label="Prices" className={`${iconLink} text-[#006c49] md:hidden dark:text-[#6ffbbe]`}>
          <Tags className="size-[1.1rem]" />
        </Link>
        <Link href="/features" title="Features" aria-label="Features" className={`${iconLink} md:hidden`}>
          <LayoutGrid className="size-[1.1rem]" />
        </Link>
        <DownloadAppButton />
        <ThemeToggle compact />
        <Link href="/home" title="Homepage" aria-label="Homepage" className={`${iconLink} text-[#006c49] md:hidden dark:text-[#6ffbbe]`}>
          <Home className="size-[1.1rem]" />
        </Link>
        {isAuthenticated ? (
          <Link
            href="/dashboard"
            className="ml-1 rounded-full bg-[#006c49] px-3.5 py-1.5 text-[13px] font-semibold text-white hover:bg-[#005a3c]"
          >
            Dashboard
          </Link>
        ) : (
          <Link
            href="/login"
            className="ml-1 inline-flex items-center gap-1.5 rounded-full bg-[#006c49] px-3.5 py-1.5 text-[13px] font-semibold text-white hover:bg-[#005a3c]"
          >
            <LogIn className="size-3.5" /> Sign in
          </Link>
        )}
      </nav>
    </header>
  );
}

function QuickActions({ isAuthenticated }: { isAuthenticated: boolean }) {
  return (
    <aside aria-label="Quick actions" className="flex min-h-0 flex-col gap-2">
      <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        I want to…
      </p>
      {NAVIGATOR_QUICK_ACTIONS.map((action) => (
        <Link
          key={action.id}
          href={gatewayDestination(action.href, "account", isAuthenticated)}
          className="flex max-h-14 min-h-9 flex-1 items-center justify-center rounded-lg border border-[#005a3c] bg-gradient-to-b from-[#1f9a68] to-[#006c49] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_2px_4px_-1px_rgba(0,0,0,0.25)] hover:from-[#23ab74] hover:to-[#007a52] px-3 text-center text-[14px] font-semibold transition active:translate-y-px"
        >
          {action.label}
        </Link>
      ))}
      <div className="min-h-4 flex-1" />
      <Link
        href={gatewayDestination("/dashboard/support", "account", isAuthenticated)}
        aria-label="Ask Zuri, the VentraPOS assistant"
        title="Ask Zuri"
        className="group flex shrink-0 flex-col items-center gap-1 rounded-xl px-2 py-1.5 text-center transition-colors hover:bg-[#006c49]/[0.06] dark:hover:bg-white/[0.05]"
      >
        <span className="flex size-[clamp(2.75rem,7vh,4.25rem)] items-center justify-center overflow-hidden rounded-full border border-[#e5e5e5] bg-gradient-to-b from-white to-[#f5f5f5] shadow-[0_6px_14px_-6px_rgba(0,0,0,0.35)] ring-2 ring-[#006c49]/15 transition-transform group-hover:-translate-y-0.5 group-hover:scale-105 dark:border-white/[0.12] dark:from-[#1c1c1c] dark:to-[#0f0f0f] dark:ring-[#6ffbbe]/20">
          <Image
            src={ZURI_MASCOT_SRC}
            alt=""
            width={176}
            height={176}
            sizes="88px"
            className="size-full object-contain p-1"
          />
        </span>
        <span className="text-[13px] font-semibold group-hover:text-[#006c49] dark:group-hover:text-[#6ffbbe]">
          Ask Zuri
        </span>
      </Link>
    </aside>
  );
}

function WelcomePanel({ isAuthenticated }: { isAuthenticated: boolean }) {
  return (
    <aside aria-label="Welcome" className="flex min-h-0 flex-col gap-3">
      <div className="rotate-[0.6deg] rounded-sm bg-[#fdf3a7] p-4 text-[13px] leading-relaxed text-[#4a4210] shadow-[0_6px_14px_-6px_rgba(0,0,0,0.35)] dark:bg-[#5a5418] dark:text-[#fbf3c0]">
        <p className="font-semibold">Hello, and welcome to VentraPOS!</p>
        {isAuthenticated ? (
          <p className="mt-2">
            Pick any icon to jump straight in. Follow the arrows to see how a sale moves through the shop.
          </p>
        ) : (
          <>
            <p className="mt-2">Shop tools open after you sign in. The arrows show how a sale moves through the shop.</p>
            <div className="mt-3 flex flex-col gap-1.5">
              <Link
                href="/login"
                className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#006c49] px-3 py-1.5 text-[13px] font-semibold text-white hover:bg-[#005a3c]"
              >
                <LogIn className="size-3.5" /> Sign in
              </Link>
              <Link
                href="/signup"
                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#006c49]/40 bg-white/60 px-3 py-1.5 text-[13px] font-semibold text-[#006c49] hover:bg-white dark:bg-black/20 dark:text-[#6ffbbe]"
              >
                <UserPlus className="size-3.5" /> Create free account
              </Link>
            </div>
          </>
        )}
      </div>

      <div className="flex min-h-0 flex-1 flex-col rounded-xl border border-[#e5e5e5] bg-white p-2 dark:border-white/[0.08] dark:bg-[#111]">
        <p className="px-2 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Explore
        </p>
        <div className="grid min-h-0 flex-1 grid-rows-3">
          {GATEWAY_NAV.map((item) => {
            const Icon = NAV_ICONS[item.id];
            return (
              <Link
                key={item.id}
                href={item.href}
                className="group flex min-h-0 items-center gap-3 rounded-lg px-2 hover:bg-[#006c49]/[0.06] dark:hover:bg-white/[0.05]"
              >
                <Icon className="size-[clamp(2.25rem,5.5vh,3.25rem)] shrink-0" />
                <span className="min-w-0">
                  <span className="block text-[14px] font-semibold group-hover:text-[#006c49] dark:group-hover:text-[#6ffbbe]">
                    {item.label}
                  </span>
                  <span className="block truncate text-[12px] text-muted-foreground">{item.summary}</span>
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </aside>
  );
}

function ShopBanner() {
  return (
    <Link
      href="/shop"
      className="group flex shrink-0 items-center gap-3 border-t border-[#e5e5e5] bg-gradient-to-r from-[#fafafa] to-white px-4 py-2 dark:border-white/[0.08] dark:from-[#171717] dark:to-[#111]"
    >
      <Store className="size-7 shrink-0 text-[#006c49] dark:text-[#6ffbbe]" />
      <span className="text-[14px] font-medium">Start selling online with your own shop page.</span>
      <span className="text-[14px] font-semibold text-[#006c49] group-hover:underline dark:text-[#6ffbbe]">
        Open the shop
      </span>
    </Link>
  );
}

/** Phones and small tablets: same groups, stacked, scrolling allowed. */
export function CompactNavigator({ isAuthenticated }: { isAuthenticated: boolean }) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-3 lg:hidden">
      <div className="mb-3 grid grid-cols-2 gap-2">
        {NAVIGATOR_QUICK_ACTIONS.slice(0, 4).map((action) => (
          <Link
            key={action.id}
            href={gatewayDestination(action.href, "account", isAuthenticated)}
            className="rounded-lg border border-[#005a3c] bg-gradient-to-b from-[#1f9a68] to-[#006c49] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_2px_4px_-1px_rgba(0,0,0,0.25)] hover:from-[#23ab74] hover:to-[#007a52] px-3 py-2.5 text-center text-[13px] font-semibold"
          >
            {action.label}
          </Link>
        ))}
      </div>
      <div className="flex flex-col gap-3">
        {NAVIGATOR_GROUPS.map((group) => {
          const tone = TONES[group.tone];
          return (
            <section key={group.id} className={`overflow-hidden rounded-xl border ${tone.panel}`}>
              <h2 className={`${tone.strip} px-3 py-1 text-[12px] font-semibold text-white`}>{group.label}</h2>
              <div className="grid grid-cols-4 gap-y-3 px-1 py-3">
                {group.rows.flat().map((tile) => {
                  const Icon = NAVIGATOR_PICTOGRAMS[tile.icon];
                  return (
                    <Link
                      key={tile.id}
                      href={gatewayDestination(tile.href, "account", isAuthenticated)}
                      className="flex min-w-0 flex-col items-center gap-1 text-center"
                    >
                      <Icon className="size-12" />
                      <span className="w-full truncate px-0.5 text-[11px] font-medium">{tile.label}</span>
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        })}
        <section className={`rounded-xl border ${PANEL}`}>
          <h2 className="bg-[#003527] dark:bg-[#262626] px-3 py-1 text-[12px] font-semibold text-white">Operations</h2>
          <div className="grid grid-cols-3 gap-y-3 py-3">
            {NAVIGATOR_OPERATIONS.map((op) => {
              const Icon = MODULE_PICTOGRAMS[op.id];
              return (
                <Link
                  key={op.id}
                  href={gatewayDestination(op.href, op.access, isAuthenticated)}
                  className="flex flex-col items-center gap-1 text-center"
                >
                  <Icon className="size-12" />
                  <span className="text-[11px] font-medium">{op.label}</span>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

/**
 * The Navigator panel itself: grouped tiles with flow arrows, the Operations
 * column and the shop banner. It fills whatever height its parent gives it.
 */
export function NavigatorBoard({
  isAuthenticated,
  title = "Navigator",
  note,
  headingAs: Heading = "h2",
  className = "",
}: {
  isAuthenticated: boolean;
  title?: string;
  note?: string;
  headingAs?: "h1" | "h2";
  className?: string;
}) {
  return (
    <div className={`flex min-h-0 flex-col overflow-hidden rounded-xl border border-[#e5e5e5] bg-white shadow-sm dark:border-white/[0.08] dark:bg-[#111] ${className}`}>
      <div className="flex shrink-0 items-end justify-between px-4 pt-2.5">
        <Heading className="font-[family-name:var(--font-display)] text-[17px] font-semibold text-[#006c49] dark:text-[#6ffbbe]">
          {title}
        </Heading>
        {note ? <span className="pb-0.5 text-[12px] text-muted-foreground">{note}</span> : null}
      </div>
      <div className="mx-4 mt-1.5 h-[3px] shrink-0 rounded-full bg-gradient-to-r from-[#006c49] via-[#2bb57c] to-transparent" />

      <div className={`grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_clamp(8.5rem,11vw,11rem)] gap-2.5 p-3 ${TILE_VARS}`}>
        <div
          className="grid min-h-0 gap-2"
          style={{
            gridTemplateRows: NAVIGATOR_GROUPS.map((g) => `minmax(0, ${g.rows.length}fr)`).join(" "),
          }}
        >
          {NAVIGATOR_GROUPS.map((group) => (
            <Group key={group.id} group={group} isAuthenticated={isAuthenticated} />
          ))}
        </div>
        <Operations isAuthenticated={isAuthenticated} />
      </div>

      <ShopBanner />
    </div>
  );
}

export function ModuleGateway({ isAuthenticated }: { isAuthenticated: boolean }) {
  return (
    <main className="flex h-dvh flex-col overflow-hidden bg-[#f5f5f5] text-foreground dark:bg-[#0a0a0a]">
      <TopBar isAuthenticated={isAuthenticated} />
      <NavigatorOverlayHost isAuthenticated={isAuthenticated} />

      <CompactNavigator isAuthenticated={isAuthenticated} />

      <div className="hidden min-h-0 flex-1 gap-3 p-3 lg:grid lg:grid-cols-[12rem_minmax(0,1fr)_14rem] xl:grid-cols-[13.5rem_minmax(0,1fr)_16rem] 2xl:grid-cols-[15rem_minmax(0,1fr)_18rem]">
        <QuickActions isAuthenticated={isAuthenticated} />

        <NavigatorBoard
          isAuthenticated={isAuthenticated}
          headingAs="h1"
          note={!isAuthenticated ? "Sign in to open shop tools" : undefined}
        />

        <WelcomePanel isAuthenticated={isAuthenticated} />
      </div>
    </main>
  );
}
