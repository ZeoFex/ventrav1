"use client";

import { useCallback, useEffect, useState } from "react";
import { LayoutGrid, X } from "lucide-react";
import { CompactNavigator, NavigatorBoard } from "@/app/components/landing/module-gateway";
import { cn } from "@/lib/utils";
import { NAVIGATOR_SHORTCUT, OPEN_NAVIGATOR_EVENT, openNavigator } from "./navigator-events";

export { OPEN_NAVIGATOR_EVENT, NAVIGATOR_SHORTCUT, openNavigator };

/**
 * The Navigator as a pop-up over the current page. Mount once per layout; open it
 * with `openNavigator()` or Alt+N. Picking a tile goes to that page and closes it.
 */
export function NavigatorOverlayHost({ isAuthenticated }: { isAuthenticated: boolean }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === "KeyN") {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener(OPEN_NAVIGATOR_EVENT, onOpen);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(OPEN_NAVIGATOR_EVENT, onOpen);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Navigator"
      className="fixed inset-0 z-[90] flex items-center justify-center p-2 sm:p-4"
    >
      <button
        type="button"
        aria-label="Close Navigator"
        onClick={close}
        className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
      />
      <div
        // Any link inside (tile, quick action, shop banner) closes the pop-up as it navigates.
        onClickCapture={(e) => {
          if ((e.target as HTMLElement).closest("a")) close();
        }}
        className={cn(
          "relative flex h-[min(92dvh,54rem)] w-[min(98vw,84rem)] flex-col overflow-hidden rounded-2xl border border-[#e5e5e5] bg-[#f5f5f5] shadow-2xl",
          "dark:border-white/[0.1] dark:bg-[#0a0a0a]",
        )}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#e5e5e5] bg-white px-4 py-2 dark:border-white/[0.08] dark:bg-[#111]">
          <p className="inline-flex items-center gap-2 text-[14px] font-semibold">
            <LayoutGrid className="size-4 text-[#006c49] dark:text-[#6ffbbe]" />
            Where do you want to go?
          </p>
          <div className="flex items-center gap-2">
            <kbd className="hidden rounded border border-border px-1.5 py-0.5 font-sans text-[11px] text-muted-foreground sm:inline">
              {NAVIGATOR_SHORTCUT} or Esc
            </kbd>
            <button
              type="button"
              onClick={close}
              aria-label="Close Navigator"
              className="inline-flex size-8 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
        <CompactNavigator isAuthenticated={isAuthenticated} />
        <div className="hidden min-h-0 flex-1 p-3 lg:flex">
          <NavigatorBoard
            isAuthenticated={isAuthenticated}
            className="flex-1"
            note={!isAuthenticated ? "Sign in to open shop tools" : undefined}
          />
        </div>
      </div>
    </div>
  );
}

/** Header button that opens the Navigator pop-up. */
export function NavigatorButton({ className, labelClassName }: { className?: string; labelClassName?: string }) {
  return (
    <button
      type="button"
      onClick={openNavigator}
      title={`Navigator: go anywhere (${NAVIGATOR_SHORTCUT})`}
      aria-label="Open the Navigator"
      data-tour-target="header-navigator"
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-full bg-[#006c49] px-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#005a3c] sm:px-3.5 dark:bg-[#6ffbbe] dark:text-[#003527] dark:hover:bg-[#5ee8ab]",
        className,
      )}
    >
      <LayoutGrid className="size-4" />
      <span className={cn("hidden sm:inline", labelClassName)}>Navigator</span>
    </button>
  );
}
