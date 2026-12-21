/**
 * Offline time limit.
 *
 * A device may keep working offline (sales, products, customers, expenses
 * saved on the device) for up to OFFLINE_LIMIT_MS after it was last online.
 * After that, nothing new can be saved offline until the device reconnects,
 * so saved work cannot pile up on one device for too long.
 */

export const OFFLINE_LIMIT_DAYS = 3;
export const OFFLINE_LIMIT_MS = OFFLINE_LIMIT_DAYS * 24 * 60 * 60 * 1000;

const LAST_ONLINE_KEY = "ventra_last_online_at";

export const OFFLINE_LIMIT_MESSAGE =
  `You have been offline for more than ${OFFLINE_LIMIT_DAYS} days. ` +
  "Connect to the internet so your saved work can sync, then you can keep working.";

export class OfflineLimitError extends Error {
  constructor() {
    super(OFFLINE_LIMIT_MESSAGE);
    this.name = "OfflineLimitError";
  }
}

export interface OfflineWindow {
  /** Last time this device was seen online (ms), or null if never recorded. */
  lastOnlineAt: number | null;
  /** Time left before offline saving stops (ms, never below 0). */
  remainingMs: number;
  /** True once the limit has passed. */
  expired: boolean;
}

function storage(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

/** Record that the device is online now. */
export function markOnline(now: number = Date.now()): void {
  try {
    storage()?.setItem(LAST_ONLINE_KEY, String(now));
  } catch {
    /* storage full or blocked: ignore */
  }
}

export function getLastOnlineAt(): number | null {
  const raw = storage()?.getItem(LAST_ONLINE_KEY);
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** Pure calculation, exported for tests. */
export function computeOfflineWindow(lastOnlineAt: number | null, now: number): OfflineWindow {
  // Never recorded (first run after this update): allow the full window.
  if (lastOnlineAt == null) {
    return { lastOnlineAt: null, remainingMs: OFFLINE_LIMIT_MS, expired: false };
  }
  // A clock set backwards must not grant extra time beyond the limit.
  const elapsed = Math.max(0, now - lastOnlineAt);
  const remaining = OFFLINE_LIMIT_MS - elapsed;
  return {
    lastOnlineAt,
    remainingMs: Math.max(0, remaining),
    expired: remaining <= 0,
  };
}

export function getOfflineWindow(now: number = Date.now()): OfflineWindow {
  return computeOfflineWindow(getLastOnlineAt(), now);
}

/** Throws OfflineLimitError when the device has been offline too long. */
export function assertOfflineAllowed(now: number = Date.now()): void {
  if (getOfflineWindow(now).expired) throw new OfflineLimitError();
}

/** "2 days 5 hours", "5 hours 10 minutes", "40 minutes". */
export function formatRemaining(ms: number): string {
  const totalMinutes = Math.max(0, Math.floor(ms / 60000));
  const days = Math.floor(totalMinutes / (24 * 60));
  const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
  const minutes = totalMinutes % 60;
  const part = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
  if (days > 0) return hours > 0 ? `${part(days, "day")} ${part(hours, "hour")}` : part(days, "day");
  if (hours > 0) return minutes > 0 ? `${part(hours, "hour")} ${part(minutes, "minute")}` : part(hours, "hour");
  return part(Math.max(minutes, 1), "minute");
}
