"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ChevronRight } from "lucide-react";
import {
    CatalogAdminMobileMenuButton,
    CatalogAdminSidebar,
    TAB_META,
} from "./catalog-admin-sidebar";
import type { TabId } from "./catalog-admin-types";

type Props = {
    tab: TabId;
    onTabChange: (tab: TabId) => void;
    onOpenZuri: () => void;
    mobileOpen: boolean;
    onMobileOpenChange: (open: boolean) => void;
    headerActions: ReactNode;
    children: ReactNode;
};

const COLLAPSE_KEY = "ventra-admin-sidebar-collapsed";

export function CatalogAdminShell({
    tab,
    onTabChange,
    onOpenZuri,
    mobileOpen,
    onMobileOpenChange,
    headerActions,
    children,
}: Props) {
    const meta = TAB_META[tab];
    // The shell only renders in the browser (after the admin token is read), so localStorage is safe here.
    const [collapsed, setCollapsed] = useState(
        () => typeof window !== "undefined" && window.localStorage.getItem(COLLAPSE_KEY) === "1"
    );

    const changeCollapsed = (next: boolean) => {
        setCollapsed(next);
        window.localStorage.setItem(COLLAPSE_KEY, next ? "1" : "0");
    };

    return (
        <div className="min-h-dvh bg-[var(--admin-canvas)]">
            <CatalogAdminSidebar
                tab={tab}
                onTabChange={onTabChange}
                onOpenZuri={onOpenZuri}
                mobileOpen={mobileOpen}
                onMobileOpenChange={onMobileOpenChange}
                collapsed={collapsed}
                onCollapsedChange={changeCollapsed}
            />

            <div
                className={cn(
                    "flex min-h-dvh flex-col motion-safe:transition-[padding] motion-safe:duration-300 motion-safe:ease-in-out",
                    collapsed ? "lg:pl-[5rem]" : "lg:pl-[17.5rem]"
                )}
            >
                <header className="sticky top-0 z-20 border-b border-[var(--admin-line)] bg-surface-card/90 backdrop-blur-md dark:bg-[#0a0a0a]/90">
                    <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
                        <div className="flex min-w-0 items-center gap-3">
                            <CatalogAdminMobileMenuButton
                                onClick={() => onMobileOpenChange(true)}
                            />
                            <div className="min-w-0">
                                <nav
                                    aria-label="Breadcrumb"
                                    className="flex items-center gap-1 text-[11.5px] font-medium text-muted-foreground"
                                >
                                    <span>Platform admin</span>
                                    <ChevronRight className="size-3 opacity-60" aria-hidden />
                                    <span className="truncate text-[var(--admin-accent)]">
                                        {meta.title}
                                    </span>
                                </nav>
                                <h1 className="truncate font-[family-name:var(--font-display)] text-lg font-semibold leading-tight tracking-tight text-foreground sm:text-xl">
                                    {meta.title}
                                </h1>
                            </div>
                        </div>
                        <div className="flex shrink-0 items-center justify-end gap-1">
                            {headerActions}
                        </div>
                    </div>
                </header>

                <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
                    <p className="mx-auto mb-5 max-w-7xl text-sm text-muted-foreground">
                        {meta.description}
                    </p>
                    {children}
                </main>
            </div>
        </div>
    );
}
