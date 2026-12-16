"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { PosProductView } from "./pos-product-card";

const KEY = "ventra-pos-product-view";
const listeners = new Set<() => void>();

function read(): PosProductView {
  try {
    return window.localStorage.getItem(KEY) === "list" ? "list" : "grid";
  } catch {
    return "grid";
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Grid or list for the POS product area, remembered on this device. Grid by default. */
export function usePosProductView(): [PosProductView, (view: PosProductView) => void] {
  const view = useSyncExternalStore(subscribe, read, () => "grid" as const);
  const setView = useCallback((next: PosProductView) => {
    try {
      window.localStorage.setItem(KEY, next);
    } catch {
      // Private mode: the choice just lasts for this page.
    }
    listeners.forEach((listener) => listener());
  }, []);
  return [view, setView];
}
