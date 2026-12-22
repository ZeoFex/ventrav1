"use client";

import { useEffect } from "react";

/**
 * Caches the earlier service worker filled with stale-while-revalidate copies of pages,
 * page data and scripts. They made users see an old version until a hard refresh.
 */
const STALE_CACHES = [
    "start-url",
    "pages",
    "pages-rsc",
    "pages-rsc-prefetch",
    "next-data",
    "apis",
    "static-js-assets",
    "static-style-assets",
    "static-data-assets",
    "next-static-js-assets",
    "cross-origin",
];

/** How often an open tab checks for a newer deploy. */
const CHECK_EVERY_MS = 10 * 60 * 1000;

/**
 * Keeps every open tab on the latest deploy without a hard refresh:
 * clears the old stale caches once, checks for a new service worker when the tab
 * regains focus (and every few minutes), and reloads once when a new one takes over.
 */
export function AppUpdater() {
    useEffect(() => {
        if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

        if ("caches" in window) {
            void Promise.all(STALE_CACHES.map((name) => caches.delete(name))).catch(() => undefined);
        }

        // Reload once when a new service worker takes control, but not on the very first install.
        const hadController = !!navigator.serviceWorker.controller;
        let reloaded = false;
        const onControllerChange = () => {
            if (!hadController || reloaded) return;
            reloaded = true;
            window.location.reload();
        };
        navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);

        const check = () => {
            void navigator.serviceWorker
                .getRegistration()
                .then((reg) => reg?.update())
                .catch(() => undefined);
        };
        const onVisible = () => {
            if (document.visibilityState === "visible") check();
        };
        document.addEventListener("visibilitychange", onVisible);
        window.addEventListener("focus", check);
        const timer = window.setInterval(check, CHECK_EVERY_MS);

        return () => {
            navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
            document.removeEventListener("visibilitychange", onVisible);
            window.removeEventListener("focus", check);
            window.clearInterval(timer);
        };
    }, []);

    return null;
}
