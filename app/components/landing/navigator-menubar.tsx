"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { ArrowRight, Check, Search, ShoppingCart, X, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { NAVIGATOR_SHORTCUT, openNavigator } from "@/app/components/navigator/navigator-events";
import { BrandMark } from "@/app/components/brand-mark";
import {
  NAVIGATOR_GROUPS,
  NAVIGATOR_OPERATIONS,
  gatewayDestination,
} from "./module-gateway-config";
import { NAVIGATOR_PICTOGRAMS } from "./navigator-pictograms";

/* ------------------------------------------------------------------ */
/* Menu model                                                          */
/* ------------------------------------------------------------------ */

type Item =
  | { kind: "sep" }
  | { kind: "label"; text: string }
  | {
      kind: "item";
      label: string;
      shortcut?: string;
      checked?: boolean;
      hint?: string;
      run: () => void;
    };

/** A menu either drops down `items`, or (with `action`) runs straight away when clicked. */
type Menu = {
  id: string;
  label: string;
  items: Item[];
  action?: () => void;
  title?: string;
  icon?: LucideIcon;
  /** The action goes to another page rather than opening a dialog. */
  link?: boolean;
};

type DialogId = "about" | "quickstart" | "shortcuts" | "find" | null;

const noopSubscribe = () => () => {};

/** True inside the VentraPOS desktop app, which already has its own native menu bar. */
function useInDesktopApp() {
  return useSyncExternalStore(
    noopSubscribe,
    () => Boolean((window as Window & { electronAPI?: { isElectron?: boolean } }).electronAPI?.isElectron),
    () => false
  );
}

function useIsMac() {
  return useSyncExternalStore(
    noopSubscribe,
    () => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent),
    () => false
  );
}

/* ------------------------------------------------------------------ */
/* Menubar                                                             */
/* ------------------------------------------------------------------ */

/**
 * Desktop-app style menu bar for the Navigator (Edit · View · Window · Help).
 * Works with mouse (click to open, hover to switch) and keyboard (arrows, Enter, Esc).
 */
export function NavigatorMenubar({ isAuthenticated }: { isAuthenticated: boolean }) {
  const router = useRouter();
  const { theme, resolvedTheme, setTheme } = useTheme();
  const isMac = useIsMac();
  const inDesktopApp = useInDesktopApp();
  const mod = isMac ? "⌘" : "Ctrl+";
  const [open, setOpen] = useState<string | null>(null);
  const [activeIdx, setActiveIdx] = useState(-1);
  const [dialog, setDialog] = useState<DialogId>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [copied, setCopied] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);
  const triggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const go = useCallback(
    (href: string, access: "public" | "account" = "public") => router.push(gatewayDestination(href, access, isAuthenticated)),
    [router, isAuthenticated],
  );
  const openWindow = (href: string, access: "public" | "account", features?: string) =>
    window.open(gatewayDestination(href, access, isAuthenticated), "_blank", features);

  // Track full-screen state so the View menu label stays right.
  useEffect(() => {
    const onFs = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.().catch(() => undefined);
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked */
    }
  };

  const menus: Menu[] = useMemo(
    () => [
      {
        id: "edit",
        label: "Edit",
        items: [
          { kind: "item", label: "Find a module…", shortcut: `${mod}K`, run: () => setDialog("find") },
          { kind: "sep" },
          { kind: "item", label: "Preferences…", shortcut: `${mod},`, run: () => go("/dashboard/settings", "account") },
          { kind: "item", label: "My profile", run: () => go("/dashboard/settings/profile", "account") },
          { kind: "item", label: "Business & receipt settings", run: () => go("/dashboard/settings/receipt", "account") },
          { kind: "sep" },
          { kind: "item", label: copied ? "Link copied" : "Copy link to this page", run: () => void copyLink() },
        ],
      },
      {
        id: "view",
        label: "View",
        items: [
          { kind: "label", text: "Theme" },
          { kind: "item", label: "Light", checked: theme === "light", run: () => setTheme("light") },
          { kind: "item", label: "Dark", checked: theme === "dark", run: () => setTheme("dark") },
          { kind: "item", label: "Match my device", hint: resolvedTheme === "dark" ? "dark now" : "light now", checked: theme === "system", run: () => setTheme("system") },
          { kind: "sep" },
          { kind: "item", label: fullscreen ? "Exit full screen" : "Enter full screen", shortcut: "F11", run: toggleFullscreen },
          { kind: "item", label: "Open the full dashboard view", run: () => go("/dashboard", "account") },
          { kind: "sep" },
          { kind: "item", label: "Reload", shortcut: `${mod}R`, run: () => window.location.reload() },
        ],
      },
      {
        id: "window",
        label: "Window",
        items: [
          { kind: "item", label: "Point of Sale window", hint: "for the till", run: () => openWindow("/dashboard/pos/sale", "account", "popup,width=1280,height=820") },
          { kind: "item", label: "Dashboard in a new window", run: () => openWindow("/dashboard", "account") },
          { kind: "sep" },
          { kind: "item", label: "Online Shop in a new tab", run: () => openWindow("/shop", "public") },
        ],
      },
      {
        id: "navigator",
        label: "Navigator",
        title: `Open the Navigator from anywhere (${NAVIGATOR_SHORTCUT})`,
        items: [],
        action: openNavigator,
      },
      {
        id: "shop",
        label: "Shop",
        title: "Open the VentraPOS online shop",
        items: [],
        icon: ShoppingCart,
        link: true,
        action: () => go("/shop"),
      },
      {
        id: "help",
        label: "Help",
        items: [
          { kind: "item", label: "Quick start guide", shortcut: "F1", run: () => setDialog("quickstart") },
          { kind: "item", label: "Video guides", hint: "watch", run: () => go("/guides") },
          { kind: "item", label: "Help Centre", run: () => go("/help") },
          { kind: "item", label: "Ask Zuri", run: () => go("/dashboard/support", "account") },
          { kind: "item", label: "Keyboard shortcuts", shortcut: "?", run: () => setDialog("shortcuts") },
          { kind: "sep" },
          { kind: "item", label: "Contact support", run: () => go("/contact") },
          { kind: "item", label: "What's new", run: () => go("/changelog") },
          { kind: "item", label: "About VentraPOS", run: () => setDialog("about") },
        ],
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isAuthenticated, mod, theme, resolvedTheme, fullscreen, copied, go, setTheme],
  );

  const current = menus.find((m) => m.id === open) ?? null;
  const actionable = (m: Menu) => m.items.map((it, i) => (it.kind === "item" ? i : -1)).filter((i) => i >= 0);

  const openMenu = (id: string, focusFirst = false) => {
    setOpen(id);
    const m = menus.find((x) => x.id === id);
    setActiveIdx(focusFirst && m ? actionable(m)[0] ?? -1 : -1);
  };
  const close = useCallback((refocus?: string) => {
    setOpen(null);
    setActiveIdx(-1);
    if (refocus) triggerRefs.current[refocus]?.focus();
  }, []);

  const activate = (it: Item) => {
    if (it.kind !== "item") return;
    close();
    it.run();
  };

  // Close on outside click.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!barRef.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open, close]);

  // Global shortcuts.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = !!target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
      const modKey = e.metaKey || e.ctrlKey;
      if (modKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setDialog("find");
      } else if (modKey && e.key === ",") {
        e.preventDefault();
        go("/dashboard/settings", "account");
      } else if (e.key === "F1") {
        e.preventDefault();
        setDialog("quickstart");
      } else if (e.key === "?" && !typing && !modKey) {
        setDialog("shortcuts");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  const onBarKeyDown = (e: React.KeyboardEvent) => {
    const ids = menus.map((m) => m.id);
    const focusedTrigger = ids.find((id) => triggerRefs.current[id] === document.activeElement);
    const baseId = open ?? focusedTrigger;
    if (!baseId) return;
    const i = ids.indexOf(baseId);
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const next = ids[(i + (e.key === "ArrowRight" ? 1 : -1) + ids.length) % ids.length];
      triggerRefs.current[next]?.focus();
      if (open) openMenu(next, true);
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        openMenu(baseId, true);
        return;
      }
      const acts = current ? actionable(current) : [];
      if (acts.length === 0) return;
      const pos = acts.indexOf(activeIdx);
      const nextPos = e.key === "ArrowDown" ? (pos + 1) % acts.length : (pos - 1 + acts.length) % acts.length;
      setActiveIdx(acts[pos === -1 ? (e.key === "ArrowDown" ? 0 : acts.length - 1) : nextPos]);
    } else if ((e.key === "Enter" || e.key === " ") && open && current && activeIdx >= 0) {
      e.preventDefault();
      activate(current.items[activeIdx]);
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      close(open);
    }
  };

  return (
    <>
      <div ref={barRef} role="menubar" aria-label="VentraPOS menu" onKeyDown={onBarKeyDown} className={cn("relative hidden items-center gap-0.5", !inDesktopApp && "md:flex")}>
        {menus.map((m) => {
          const isOpen = open === m.id;
          return (
            <div key={m.id} className="relative">
              <button
                ref={(el) => {
                  triggerRefs.current[m.id] = el;
                }}
                type="button"
                role="menuitem"
                aria-expanded={m.action ? undefined : isOpen}
                aria-haspopup={m.link ? undefined : m.action ? "dialog" : "menu"}
                title={m.title}
                onClick={() => {
                  if (m.action) {
                    close();
                    m.action();
                  } else if (isOpen) close();
                  else openMenu(m.id);
                }}
                onMouseEnter={() => {
                  if (open && open !== m.id && !m.action) openMenu(m.id);
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#95d3ba]",
                  m.id === "app" ? "font-semibold" : "font-medium",
                  isOpen
                    ? "bg-[#006c49] text-white dark:bg-[#6ffbbe] dark:text-[#003527]"
                    : "text-foreground/80 hover:bg-[#006c49]/[0.08] hover:text-foreground dark:hover:bg-white/[0.08]",
                )}
              >
                {m.icon ? <m.icon className="size-3.5" aria-hidden /> : null}
                {m.label}
              </button>
              {isOpen && !m.action ? (
                <div
                  role="menu"
                  aria-label={m.label}
                  className="absolute left-0 top-[calc(100%+6px)] z-50 min-w-[15.5rem] rounded-lg border border-[#e5e5e5] bg-white p-1 shadow-[0_14px_36px_-12px_rgba(0,0,0,0.35)] dark:border-white/[0.1] dark:bg-[#161616]"
                >
                  {m.items.map((it, idx) =>
                    it.kind === "sep" ? (
                      <div key={idx} role="separator" className="my-1 h-px bg-[#ececec] dark:bg-white/[0.08]" />
                    ) : it.kind === "label" ? (
                      <p key={idx} className="px-2.5 pb-0.5 pt-1.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                        {it.text}
                      </p>
                    ) : (
                      <button
                        key={idx}
                        type="button"
                        role={it.checked !== undefined ? "menuitemradio" : "menuitem"}
                        aria-checked={it.checked}
                        onMouseEnter={() => setActiveIdx(idx)}
                        onClick={() => activate(it)}
                        className={cn(
                          "flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-[13px]",
                          activeIdx === idx ? "bg-[#006c49] text-white dark:bg-[#6ffbbe] dark:text-[#003527]" : "text-foreground",
                        )}
                      >
                        <span className="flex w-3.5 shrink-0 justify-center">
                          {it.checked ? <Check className="size-3.5" /> : null}
                        </span>
                        <span className="flex-1 truncate">{it.label}</span>
                        {it.hint ? (
                          <span className={cn("text-[11px]", activeIdx === idx ? "opacity-80" : "text-muted-foreground")}>{it.hint}</span>
                        ) : null}
                        {it.shortcut ? (
                          <kbd className={cn("font-sans text-[11px] tabular-nums", activeIdx === idx ? "opacity-80" : "text-muted-foreground")}>
                            {it.shortcut}
                          </kbd>
                        ) : null}
                      </button>
                    ),
                  )}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {dialog === "find" ? <FindDialog open onClose={() => setDialog(null)} isAuthenticated={isAuthenticated} /> : null}
      {dialog === "quickstart" ? (
        <QuickStartDialog open onClose={() => setDialog(null)} isAuthenticated={isAuthenticated} />
      ) : null}
      <ShortcutsDialog open={dialog === "shortcuts"} onClose={() => setDialog(null)} mod={mod} isMac={isMac} />
      <AboutDialog open={dialog === "about"} onClose={() => setDialog(null)} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Dialogs                                                             */
/* ------------------------------------------------------------------ */

function Dialog({
  open,
  onClose,
  title,
  wide,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  wide?: boolean;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center bg-black/40 p-4 pt-[10vh] backdrop-blur-[2px]" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" aria-label="Close" className="absolute inset-0 cursor-default" onClick={onClose} />
      <div className={cn("relative w-full overflow-hidden rounded-xl border border-[#e5e5e5] bg-white shadow-2xl dark:border-white/[0.1] dark:bg-[#141414]", wide ? "max-w-2xl" : "max-w-md")}>
        <div className="flex items-center justify-between border-b border-[#ececec] px-4 py-3 dark:border-white/[0.08]">
          <h2 className="text-[14px] font-semibold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-black/5 dark:hover:bg-white/10">
            <X className="size-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

type FindEntry = { id: string; label: string; section: string; href: string; access: "public" | "account"; icon?: keyof typeof NAVIGATOR_PICTOGRAMS };

function FindDialog({ open, onClose, isAuthenticated }: { open: boolean; onClose: () => void; isAuthenticated: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const entries = useMemo<FindEntry[]>(() => {
    const tiles = NAVIGATOR_GROUPS.flatMap((g) =>
      g.rows.flat().map((t) => ({ id: t.id, label: t.label, section: g.label, href: t.href, access: "account" as const, icon: t.icon })),
    );
    const ops = NAVIGATOR_OPERATIONS.map((o) => ({ id: `op-${o.id}`, label: o.label, section: "Operations", href: o.href, access: o.access }));
    const extra: FindEntry[] = [
      { id: "guides", label: "Video guides", section: "Help", href: "/guides", access: "public" },
      { id: "help", label: "Help Centre", section: "Help", href: "/help", access: "public" },
      { id: "pricing", label: "Prices & plans", section: "VentraPOS", href: "/pricing", access: "public" },
      { id: "download", label: "Download desktop app", section: "VentraPOS", href: "/download", access: "public" },
    ];
    return [...tiles, ...ops, ...extra];
  }, []);

  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? entries.filter((e) => e.label.toLowerCase().includes(t) || e.section.toLowerCase().includes(t)) : entries;
  }, [entries, q]);

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 30);
    return () => window.clearTimeout(t);
  }, [open]);

  const choose = (e: FindEntry | undefined) => {
    if (!e) return;
    onClose();
    router.push(gatewayDestination(e.href, e.access, isAuthenticated));
  };

  return (
    <Dialog open={open} onClose={onClose} title="Find a module">
      <div className="border-b border-[#ececec] p-3 dark:border-white/[0.08]">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setSel(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setSel((s) => Math.min(results.length - 1, s + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setSel((s) => Math.max(0, s - 1));
              } else if (e.key === "Enter") {
                e.preventDefault();
                choose(results[sel]);
              }
            }}
            placeholder="Type a module, e.g. refunds, stock take, staff…"
            className="h-10 w-full rounded-lg border border-[#e5e5e5] bg-transparent pl-9 pr-3 text-sm outline-none focus:border-[#95d3ba] focus:ring-2 focus:ring-[#95d3ba]/25 dark:border-white/[0.12]"
          />
        </label>
      </div>
      <ul className="max-h-[50vh] overflow-y-auto p-1.5" role="listbox">
        {results.length === 0 ? <li className="px-3 py-6 text-center text-sm text-muted-foreground">No module matches “{q}”.</li> : null}
        {results.map((e, i) => {
          const Icon = e.icon ? NAVIGATOR_PICTOGRAMS[e.icon] : null;
          return (
            <li key={e.id} role="option" aria-selected={i === sel}>
              <button
                type="button"
                onMouseEnter={() => setSel(i)}
                onClick={() => choose(e)}
                className={cn("flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left", i === sel ? "bg-[#006c49]/[0.08] dark:bg-white/[0.06]" : "")}
              >
                <span className="flex size-7 shrink-0 items-center justify-center">
                  {Icon ? <Icon className="size-7" /> : <ArrowRight className="size-4 text-muted-foreground" />}
                </span>
                <span className="flex-1 text-[13.5px] font-medium">{e.label}</span>
                <span className="text-[11.5px] text-muted-foreground">{e.section}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </Dialog>
  );
}

const QUICK_STEPS: { title: string; body: string; href?: string; access?: "public" | "account"; cta?: string }[] = [
  {
    title: "Sign in or create your shop",
    body: "Owners sign in with email. Cashiers and managers sign in with the phone number the owner added for them.",
    href: "/login",
    access: "public",
    cta: "Go to sign in",
  },
  {
    title: "Read the Navigator left to right",
    body: "Each coloured band is one area of the shop: Point of Sale, Inventory, Money and Team. Arrows show the usual order of work, for example Customer Orders → Make a Sale → Sales History.",
  },
  {
    title: "Use “I want to…” for daily jobs",
    body: "The green buttons on the left jump straight to the jobs you do many times a day: make a sale, add a product, find a customer, run end of day.",
  },
  {
    title: "Check the business in Operations",
    body: "Reports, Sales Overview, Financial Center and Discounts sit on the right, so you can see how the shop is doing without leaving the Navigator.",
  },
  {
    title: "Find anything fast",
    body: "Press Ctrl/⌘ K (Edit → Find a module) and type what you need, such as “refund” or “stock take”.",
  },
  {
    title: "Learn with videos and Zuri",
    body: "Help → Video guides shows short how-to videos. Ask Zuri, the assistant, any question about using VentraPOS.",
    href: "/guides",
    access: "public",
    cta: "Watch video guides",
  },
];

function QuickStartDialog({ open, onClose, isAuthenticated }: { open: boolean; onClose: () => void; isAuthenticated: boolean }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const s = QUICK_STEPS[step];
  const last = step === QUICK_STEPS.length - 1;
  return (
    <Dialog open={open} onClose={onClose} title="Quick start guide" wide>
      <div className="grid gap-0 sm:grid-cols-[13rem_minmax(0,1fr)]">
        <ol className="hidden border-r border-[#ececec] p-2 sm:block dark:border-white/[0.08]">
          {QUICK_STEPS.map((x, i) => (
            <li key={x.title}>
              <button
                type="button"
                onClick={() => setStep(i)}
                className={cn(
                  "flex w-full items-start gap-2 rounded-md px-2 py-2 text-left text-[12.5px]",
                  i === step ? "bg-[#006c49]/[0.08] font-semibold text-foreground dark:bg-white/[0.06]" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-full text-[10.5px] font-bold", i < step ? "bg-[#006c49] text-white" : i === step ? "bg-[#003527] text-white dark:bg-[#6ffbbe] dark:text-[#003527]" : "bg-black/[0.06] dark:bg-white/10")}>
                  {i < step ? <Check className="size-3" /> : i + 1}
                </span>
                {x.title}
              </button>
            </li>
          ))}
        </ol>
        <div className="flex min-h-[16rem] flex-col p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#006c49] dark:text-[#6ffbbe]">
            Step {step + 1} of {QUICK_STEPS.length}
          </p>
          <h3 className="mt-1 text-lg font-semibold">{s.title}</h3>
          <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">{s.body}</p>
          {s.href && !(s.href === "/login" && isAuthenticated) ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                router.push(gatewayDestination(s.href!, s.access ?? "public", isAuthenticated));
              }}
              className="mt-4 inline-flex w-fit items-center gap-1.5 text-[13.5px] font-semibold text-[#006c49] hover:underline dark:text-[#6ffbbe]"
            >
              {s.cta} <ArrowRight className="size-4" />
            </button>
          ) : null}
          <div className="mt-auto flex items-center justify-between pt-6">
            <div className="flex gap-1" aria-hidden>
              {QUICK_STEPS.map((_, i) => (
                <span key={i} className={cn("h-1.5 rounded-full transition-all", i === step ? "w-5 bg-[#006c49] dark:bg-[#6ffbbe]" : "w-1.5 bg-black/15 dark:bg-white/20")} />
              ))}
            </div>
            <div className="flex gap-2">
              <button type="button" disabled={step === 0} onClick={() => setStep((x) => x - 1)} className="h-9 rounded-full px-4 text-[13px] font-medium text-muted-foreground hover:bg-black/5 disabled:opacity-40 dark:hover:bg-white/10">
                Back
              </button>
              <button
                type="button"
                onClick={() => (last ? onClose() : setStep((x) => x + 1))}
                className="h-9 rounded-full bg-[#003527] px-5 text-[13px] font-semibold text-white hover:brightness-110 dark:bg-[#6ffbbe] dark:text-[#003527]"
              >
                {last ? "Done" : "Next"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Dialog>
  );
}

function ShortcutsDialog({ open, onClose, mod, isMac }: { open: boolean; onClose: () => void; mod: string; isMac: boolean }) {
  const rows: [string, string][] = [
    [`${mod}K`, "Find a module"],
    [`${mod},`, "Preferences"],
    ["F1", "Quick start guide"],
    ["?", "Keyboard shortcuts"],
    [isMac ? "⌘[ / ⌘]" : "Alt+← / Alt+→", "Back / Forward"],
    [`${mod}R`, "Reload"],
    ["F11", "Full screen"],
    ["← → ↑ ↓ · Enter · Esc", "Move around the menu bar"],
  ];
  return (
    <Dialog open={open} onClose={onClose} title="Keyboard shortcuts">
      <dl className="divide-y divide-[#ececec] px-4 py-1 dark:divide-white/[0.08]">
        {rows.map(([k, v]) => (
          <div key={v} className="flex items-center justify-between py-2.5 text-[13.5px]">
            <dt className="text-foreground">{v}</dt>
            <dd>
              <kbd className="rounded-md border border-[#e5e5e5] bg-[#f5f5f5] px-2 py-0.5 font-sans text-[12px] font-medium dark:border-white/[0.12] dark:bg-white/[0.06]">{k}</kbd>
            </dd>
          </div>
        ))}
      </dl>
    </Dialog>
  );
}

function AboutDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} title="About VentraPOS">
      <div className="flex flex-col items-center px-6 py-6 text-center">
        <BrandMark size={56} />
        <p className="mt-3 font-[family-name:var(--font-display)] text-xl font-bold">VentraPOS</p>
        <p className="mt-1 text-[13.5px] text-muted-foreground">
          Cloud point of sale for supermarkets, pharmacies, restaurants and growing retailers.
        </p>
        <div className="mt-5 flex gap-4 text-[13px]">
          <Link href="/about" onClick={onClose} className="font-medium text-[#006c49] hover:underline dark:text-[#6ffbbe]">
            About us
          </Link>
          <Link href="/features" onClick={onClose} className="font-medium text-[#006c49] hover:underline dark:text-[#6ffbbe]">
            Features
          </Link>
          <Link href="/contact" onClick={onClose} className="font-medium text-[#006c49] hover:underline dark:text-[#6ffbbe]">
            Contact
          </Link>
        </div>
      </div>
    </Dialog>
  );
}
