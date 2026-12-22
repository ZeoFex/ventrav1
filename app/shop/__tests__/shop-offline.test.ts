import { beforeEach, describe, expect, it } from "vitest";
import { flushOrders, queueOrder, queuedOrders } from "../shop-offline";

const DAY = 24 * 60 * 60 * 1000;

beforeEach(() => {
  const store = new Map<string, string>();
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
    key: () => null,
    length: 0,
  } as Storage;
});

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("shop order outbox", () => {
  it("keeps orders while there is no internet, then sends them", async () => {
    const now = Date.now();
    queueOrder({ body: { lines: [1] }, totalGhs: 10, itemCount: 1 }, now);
    const offline = await flushOrders(async () => {
      throw new TypeError("Failed to fetch");
    }, now);
    expect(offline.waiting).toBe(1);
    expect(queuedOrders()).toHaveLength(1);

    const online = await flushOrders(async () => json(200, { orders: [{ conversationId: "c1" }] }), now);
    expect(online.placed).toEqual([{ conversationId: "c1" }]);
    expect(online.waiting).toBe(0);
    expect(queuedOrders()).toHaveLength(0);
  });

  it("reports an order the shop refuses and does not retry it", async () => {
    queueOrder({ body: {}, totalGhs: 5, itemCount: 1 });
    const r = await flushOrders(async () => json(400, { error: "Out of stock" }));
    expect(r.refused).toEqual(["Out of stock"]);
    expect(queuedOrders()).toHaveLength(0);
  });

  it("retries later when signed out or the server fails", async () => {
    queueOrder({ body: {}, totalGhs: 5, itemCount: 1 });
    expect((await flushOrders(async () => json(401, {}))).waiting).toBe(1);
    expect((await flushOrders(async () => json(503, {}))).waiting).toBe(1);
  });

  it("drops orders older than 3 days without sending them", async () => {
    const now = Date.now();
    queueOrder({ body: {}, totalGhs: 5, itemCount: 1 }, now - 3 * DAY - 1);
    let sent = 0;
    const r = await flushOrders(async () => {
      sent++;
      return json(200, { orders: [] });
    }, now);
    expect(r.expired).toBe(1);
    expect(sent).toBe(0);
  });
});
