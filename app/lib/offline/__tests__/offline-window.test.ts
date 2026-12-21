import { describe, expect, it } from "vitest";
import {
  OFFLINE_LIMIT_MS,
  computeOfflineWindow,
  formatRemaining,
} from "../offline-window";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

describe("computeOfflineWindow", () => {
  const now = Date.UTC(2026, 11, 21, 12, 0, 0);

  it("gives the full 3 days when the device was never recorded online", () => {
    expect(computeOfflineWindow(null, now)).toEqual({
      lastOnlineAt: null,
      remainingMs: OFFLINE_LIMIT_MS,
      expired: false,
    });
  });

  it("counts down from the last time the device was online", () => {
    const w = computeOfflineWindow(now - (DAY + 5 * HOUR), now);
    expect(w.expired).toBe(false);
    expect(w.remainingMs).toBe(DAY + 19 * HOUR);
  });

  it("stops offline saving at exactly 3 days", () => {
    expect(computeOfflineWindow(now - 3 * DAY, now).expired).toBe(true);
    expect(computeOfflineWindow(now - 3 * DAY + 1, now).expired).toBe(false);
  });

  it("does not give extra time when the clock goes backwards", () => {
    const w = computeOfflineWindow(now + 10 * DAY, now);
    expect(w.remainingMs).toBe(OFFLINE_LIMIT_MS);
  });
});

describe("formatRemaining", () => {
  it("reads naturally", () => {
    expect(formatRemaining(2 * DAY + 5 * HOUR)).toBe("2 days 5 hours");
    expect(formatRemaining(DAY)).toBe("1 day");
    expect(formatRemaining(5 * HOUR + 10 * 60000)).toBe("5 hours 10 minutes");
    expect(formatRemaining(40 * 60000)).toBe("40 minutes");
    expect(formatRemaining(10_000)).toBe("1 minute");
  });
});
