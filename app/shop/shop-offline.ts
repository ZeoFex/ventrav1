/**
 * Offline support for the online shop (/shop).
 *
 * - The product list and the signed-in shopper are saved on the device, so
 *   the shop still opens and can be browsed with no internet.
 * - An order placed with no internet is kept in an outbox on the device and
 *   sent to the shop as soon as the connection is back.
 *
 * Orders wait at most OFFLINE_LIMIT_MS (3 days, the same limit as the
 * dashboard): prices and stock may have changed after that.
 */
import { OFFLINE_LIMIT_MS } from "@/app/lib/offline/offline-window";

const CATALOG_KEY = "ventra-shop-catalog-v1";
const SHOPPER_KEY = "ventra-shop-shopper-v1";
const OUTBOX_KEY = "ventra-shop-outbox-v1";

export type QueuedOrder = {
  id: string;
  createdAt: number;
  body: unknown;
  totalGhs: number;
  itemCount: number;
};

export type FlushResult = {
  /** Orders the server accepted, as /api/shop/checkout returns them. */
  placed: unknown[];
  /** Orders the shop refused (for example out of stock), with its reason. */
  refused: string[];
  /** Orders older than the limit, removed without sending. */
  expired: number;
  /** Still waiting (no internet). */
  waiting: number;
};

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked */
  }
}

export function saveCatalog(products: unknown[]): void {
  write(CATALOG_KEY, { savedAt: Date.now(), products });
}

export function loadCatalog<T>(): T[] | null {
  const saved = read<{ products?: T[] } | null>(CATALOG_KEY, null);
  return Array.isArray(saved?.products) ? saved.products : null;
}

export function saveShopper(shopper: unknown): void {
  write(SHOPPER_KEY, shopper ?? null);
}

export function loadShopper<T>(): T | null {
  return read<T | null>(SHOPPER_KEY, null);
}

export function queuedOrders(): QueuedOrder[] {
  const list = read<QueuedOrder[]>(OUTBOX_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function queueOrder(order: Omit<QueuedOrder, "id" | "createdAt">, now = Date.now()): QueuedOrder {
  const entry: QueuedOrder = { ...order, id: `ord-${now}-${Math.random().toString(36).slice(2, 7)}`, createdAt: now };
  write(OUTBOX_KEY, [...queuedOrders(), entry]);
  return entry;
}

/** True when a failed fetch means "no internet" rather than an answer from the server. */
export function isNetworkError(err: unknown): boolean {
  return err instanceof TypeError || (typeof navigator !== "undefined" && !navigator.onLine);
}

let flushing = false;

/** Send every waiting order. Safe to call often; does nothing offline. */
export async function flushOrders(
  send: (body: unknown) => Promise<Response> = (body) =>
    fetch("/api/shop/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  now = Date.now(),
): Promise<FlushResult> {
  const result: FlushResult = { placed: [], refused: [], expired: 0, waiting: 0 };
  if (flushing) return { ...result, waiting: queuedOrders().length };
  flushing = true;
  try {
    const keep: QueuedOrder[] = [];
    for (const order of queuedOrders()) {
      if (now - order.createdAt > OFFLINE_LIMIT_MS) {
        result.expired++;
        continue;
      }
      try {
        const res = await send(order.body);
        const data = (await res.json().catch(() => ({}))) as { orders?: unknown[]; error?: unknown };
        if (res.ok) {
          if (Array.isArray(data.orders)) result.placed.push(...data.orders);
        } else if (res.status === 401 || res.status >= 500) {
          // Signed out or the server is struggling: try again later.
          keep.push(order);
        } else {
          result.refused.push(typeof data.error === "string" ? data.error : "The shop could not accept this order.");
        }
      } catch {
        keep.push(order);
      }
    }
    write(OUTBOX_KEY, keep);
    result.waiting = keep.length;
    return result;
  } finally {
    flushing = false;
  }
}
