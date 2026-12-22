"use client";

import { useEffect, useState } from "react";
import { WifiOff, RefreshCw, CheckCircle2, AlertTriangle } from "lucide-react";
import { useOnlineStatus } from "@/app/lib/offline/use-online-status";
import { getSyncQueueCount } from "@/app/lib/offline/offline-db";
import { processSyncQueue } from "@/app/lib/offline/offline-sync";
import {
  OFFLINE_LIMIT_DAYS,
  formatRemaining,
  getOfflineWindow,
  type OfflineWindow,
} from "@/app/lib/offline/offline-window";

type SyncState = "idle" | "offline" | "syncing" | "synced" | "failed";

export function OfflineBanner() {
  const { isOnline } = useOnlineStatus();
  const [syncState, setSyncState] = useState<SyncState>("idle");
  const [queueCount, setQueueCount] = useState(0);
  const [offlineWindow, setOfflineWindow] = useState<OfflineWindow | null>(null);
  const [failReason, setFailReason] = useState<string | null>(null);

  // Track offline/online transitions
  useEffect(() => {
    if (!isOnline) {
      setSyncState("offline");
      getSyncQueueCount().then(setQueueCount).catch(() => {});
    } else if (syncState === "offline") {
      // Just came back online: show "syncing" only if something is waiting.
      getSyncQueueCount()
        .then((n) => setSyncState(n > 0 ? "syncing" : "idle"))
        .catch(() => setSyncState("idle"));
    }
  }, [isOnline]);

  // Listen for sync events
  useEffect(() => {
    const handleSyncStart = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      setSyncState("syncing");
      setQueueCount(detail?.count || 0);
    };

    const handleSyncComplete = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      const failed = Number(detail?.failed) || 0;
      if (failed > 0) {
        // Stay on screen until it is fixed: these changes are not in VentraPOS yet.
        setSyncState("failed");
        setQueueCount(failed);
        setFailReason(typeof detail?.error === "string" ? detail.error : null);
        return;
      }
      setSyncState("synced");
      setQueueCount(0);
      setFailReason(null);

      // Auto-hide after 3 seconds
      setTimeout(() => {
        setSyncState((s) => (s === "synced" ? "idle" : s));
      }, 3000);
    };

    window.addEventListener("ventra:sync-start", handleSyncStart);
    window.addEventListener("ventra:sync-complete", handleSyncComplete);

    return () => {
      window.removeEventListener("ventra:sync-start", handleSyncStart);
      window.removeEventListener("ventra:sync-complete", handleSyncComplete);
    };
  }, []);

  // Poll queue count when offline
  useEffect(() => {
    if (syncState !== "offline") return;
    setOfflineWindow(getOfflineWindow());
    const interval = setInterval(() => {
      getSyncQueueCount().then(setQueueCount).catch(() => {});
      setOfflineWindow(getOfflineWindow());
    }, 2000);
    return () => clearInterval(interval);
  }, [syncState]);

  if (syncState === "idle") return null;

  const expired = syncState === "offline" && offlineWindow?.expired === true;

  return (
    <div
      className={`flex items-center justify-center gap-2.5 px-4 py-2 text-[13px] font-semibold transition-all duration-300 ${
        expired || syncState === "failed"
          ? "bg-red-500/10 text-red-700 dark:bg-red-500/20 dark:text-red-300"
          : syncState === "offline"
          ? "bg-amber-500/10 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"
          : syncState === "syncing"
            ? "bg-blue-500/10 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300"
            : "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
      }`}
    >
      {syncState === "offline" && (
        <>
          <WifiOff className="size-4" />
          <span>
            {expired ? (
              <>
                Offline for more than {OFFLINE_LIMIT_DAYS} days. Connect to the internet to sync and keep
                working.
              </>
            ) : (
              <>
                You&apos;re offline. Changes will sync when you reconnect.
                {offlineWindow && (
                  <span className="ml-1 font-normal">
                    {formatRemaining(offlineWindow.remainingMs)} left to work offline.
                  </span>
                )}
              </>
            )}
            {queueCount > 0 && (
              <span className="ml-1.5 rounded-full bg-amber-500/20 px-2 py-0.5 text-[11px] font-bold dark:bg-amber-500/30">
                {queueCount} pending
              </span>
            )}
          </span>
        </>
      )}
      {syncState === "failed" && (
        <>
          <AlertTriangle className="size-4 shrink-0" />
          <span>
            {queueCount} {queueCount === 1 ? "change" : "changes"} could not be sent and {queueCount === 1 ? "is" : "are"} kept on this
            device.
            {failReason ? <span className="ml-1 font-normal">{failReason}</span> : null}
          </span>
          <button
            type="button"
            onClick={() => {
              setSyncState("syncing");
              processSyncQueue()
                .then((r) => {
                  // Nothing was sent (queue already empty, or a sync is running): settle the banner.
                  if (r.synced === 0 && r.failed === 0) {
                    getSyncQueueCount()
                      .then((n) => setSyncState(n === 0 ? "idle" : "failed"))
                      .catch(() => setSyncState("failed"));
                  }
                })
                .catch(() => setSyncState("failed"));
            }}
            className="ml-1 shrink-0 rounded-full bg-red-600 px-3 py-1 text-[12px] font-bold text-white hover:bg-red-700"
          >
            Try again
          </button>
        </>
      )}
      {syncState === "syncing" && (
        <>
          <RefreshCw className="size-4 animate-spin" />
          <span>Syncing {queueCount} pending changes...</span>
        </>
      )}
      {syncState === "synced" && (
        <>
          <CheckCircle2 className="size-4" />
          <span>All changes synced successfully!</span>
        </>
      )}
    </div>
  );
}
