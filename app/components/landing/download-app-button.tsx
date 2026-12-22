"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Download } from "lucide-react";

const noopSubscribe = () => () => {};

/**
 * Always-visible "Download" link in the top bar, so people can still get the app
 * after closing the "Install VentraPOS" popup. Hidden inside the desktop app itself.
 */
export function DownloadAppButton({ iconOnly = false }: { iconOnly?: boolean }) {
  const inDesktopApp = useSyncExternalStore(
    noopSubscribe,
    () => Boolean((window as Window & { electronAPI?: { isElectron?: boolean } }).electronAPI?.isElectron),
    () => false,
  );
  if (inDesktopApp) return null;
  if (iconOnly) {
    return (
      <Link
        href="/download"
        title="Download the VentraPOS app"
        aria-label="Download the VentraPOS app"
        className="inline-flex size-10 items-center justify-center rounded-full text-[#006c49] transition-colors hover:bg-[#006c49]/10 dark:text-[#6ffbbe] dark:hover:bg-white/[0.08]"
      >
        <Download className="size-[1.25rem]" strokeWidth={1.75} />
      </Link>
    );
  }
  return (
    <Link
      href="/download"
      title="Download the VentraPOS app"
      aria-label="Download the VentraPOS app"
      className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#006c49]/40 px-2.5 text-[13px] font-semibold text-[#006c49] transition-colors hover:bg-[#006c49]/10 sm:px-3.5 dark:border-[#6ffbbe]/40 dark:text-[#6ffbbe] dark:hover:bg-white/[0.08]"
    >
      <Download className="size-4" />
      <span className="hidden sm:inline">Download</span>
    </Link>
  );
}
