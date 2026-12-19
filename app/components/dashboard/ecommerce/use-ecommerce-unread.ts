"use client";

import { useEffect } from "react";
import useSWR from "swr";

export type EcommerceUnread = { chats: number; messages: number; orders: number };

const fetcher = async (url: string): Promise<EcommerceUnread> => {
  const res = await fetch(url);
  if (!res.ok) throw new Error("unread");
  return res.json();
};

/**
 * Online orders and customer messages the shop has not opened yet, for the
 * Ecommerce orders badge. Refreshes on a timer and as soon as a chat is opened.
 */
export function useEcommerceUnread(enabled = true): EcommerceUnread | null {
  const { data, mutate } = useSWR(enabled ? "/api/dashboard/ecommerce/unread" : null, fetcher, {
    refreshInterval: 10000,
    revalidateOnFocus: true,
    dedupingInterval: 2000,
  });

  useEffect(() => {
    if (!enabled) return;
    const refresh = () => void mutate();
    window.addEventListener("ventra:ecommerce-read", refresh);
    return () => window.removeEventListener("ventra:ecommerce-read", refresh);
  }, [enabled, mutate]);

  return data ?? null;
}
