"use client";

import { useSyncExternalStore } from "react";

/** Re-check the clock every minute so the greeting moves from morning to afternoon on its own. */
function subscribeMinute(onChange: () => void) {
  const id = window.setInterval(onChange, 60_000);
  return () => window.clearInterval(id);
}
/** Minute-rounded so the snapshot stays the same between renders within a minute. */
const clientMinute = () => Math.floor(Date.now() / 60_000);
/** The server doesn't know the shop's local time, so it renders no time-based text (avoids React error 418). */
const serverMinute = () => null;

function greetingForHour(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function HomeGreeting({
  compact = false,
  name,
}: {
  compact?: boolean;
  name?: string | null;
}) {
  const minute = useSyncExternalStore(subscribeMinute, clientMinute, serverMinute);
  const now = minute === null ? null : new Date(minute * 60_000);
  const greeting = now ? greetingForHour(now.getHours()) : "Welcome";
  const dateLabel = now
    ? new Intl.DateTimeFormat("en-GH", {
        weekday: compact ? "short" : "long",
        day: "numeric",
        month: compact ? "short" : "long",
      }).format(now)
    : "\u00a0";
  const title = name ? `${greeting}, ${name}` : greeting;

  return (
    <div className="flex min-w-0 items-end justify-between gap-3">
      <div className="min-w-0">
        <h1
          className={`font-[family-name:var(--font-display)] font-semibold leading-tight tracking-tight text-[#14261e] dark:text-white ${
            compact ? "text-[1.15rem] lg:text-[1.75rem]" : "text-[1.35rem] sm:text-2xl"
          }`}
        >
          {title}
        </h1>
        <p
          className={`mt-0.5 font-medium tracking-wide text-[#7a8c84] dark:text-muted-foreground ${
            compact ? "text-[11px] lg:text-sm" : "text-[12px] sm:text-[14px]"
          }`}
        >
          {dateLabel}
        </p>
      </div>
      {compact ? null : (
        <p className="hidden text-right text-[12px] text-muted-foreground lg:block">
          VentraPOS shop
        </p>
      )}
    </div>
  );
}
