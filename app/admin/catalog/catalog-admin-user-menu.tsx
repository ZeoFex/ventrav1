"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { ChevronDown, LogOut, Moon, Sun, UserCircle, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { authHeaders } from "./catalog-admin-utils";

type Me = { email: string; firstName: string | null; lastName: string | null };

/** Header profile button: who is signed in, plus Account, Admins, theme and Sign out. */
export function CatalogAdminUserMenu({
    token,
    onAccount,
    onAdmins,
    onSignOut,
}: {
    token: string;
    onAccount: () => void;
    onAdmins: () => void;
    onSignOut: () => void;
}) {
    const [open, setOpen] = useState(false);
    const [me, setMe] = useState<Me | null>(null);
    const ref = useRef<HTMLDivElement>(null);
    const { resolvedTheme, setTheme } = useTheme();
    const isDark = resolvedTheme === "dark";

    useEffect(() => {
        let cancelled = false;
        fetch("/api/superadmin/me", { headers: authHeaders(token) })
            .then((r) => (r.ok ? r.json() : null))
            .then((data) => {
                if (!cancelled && data) setMe(data as Me);
            })
            .catch(() => undefined);
        return () => {
            cancelled = true;
        };
    }, [token]);

    useEffect(() => {
        if (!open) return;
        const onDown = (e: MouseEvent) => {
            if (!ref.current?.contains(e.target as Node)) setOpen(false);
        };
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") setOpen(false);
        };
        document.addEventListener("mousedown", onDown);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("mousedown", onDown);
            document.removeEventListener("keydown", onKey);
        };
    }, [open]);

    const fullName = me ? [me.firstName, me.lastName].filter(Boolean).join(" ") || me.email : "Admin";
    const initials =
        (me?.firstName?.[0] ?? me?.email?.[0] ?? "A").toUpperCase() + (me?.lastName?.[0]?.toUpperCase() ?? "");

    const item =
        "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[13px] text-foreground transition-colors hover:bg-[var(--admin-canvas)]";

    return (
        <div ref={ref} className="relative">
            <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                aria-haspopup="menu"
                aria-expanded={open}
                className={cn(
                    "flex h-9 items-center gap-2 rounded-full py-1 pl-1 pr-2 transition-colors hover:bg-[var(--admin-canvas)]",
                    open && "bg-[var(--admin-canvas)]"
                )}
            >
                <span className="flex size-7 items-center justify-center rounded-full bg-[#003527] text-[11px] font-semibold text-white dark:bg-[#6ffbbe] dark:text-[#003527]">
                    {initials}
                </span>
                <span className="hidden max-w-[9rem] truncate text-[13px] font-medium text-foreground md:block">
                    {me?.firstName ?? fullName}
                </span>
                <ChevronDown
                    className={cn("size-3.5 text-muted-foreground transition-transform", open && "rotate-180")}
                    aria-hidden
                />
            </button>

            {open ? (
                <div
                    role="menu"
                    className="absolute right-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-xl border border-[var(--admin-line)] bg-card p-1.5 shadow-[0_12px_32px_-12px_rgba(0,0,0,0.25)]"
                >
                    <div className="flex items-center gap-3 px-2.5 py-2.5">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#003527] text-xs font-semibold text-white dark:bg-[#6ffbbe] dark:text-[#003527]">
                            {initials}
                        </span>
                        <div className="min-w-0">
                            <p className="truncate text-[13px] font-semibold text-foreground">{fullName}</p>
                            {me?.email ? (
                                <p className="truncate text-[11.5px] text-muted-foreground">{me.email}</p>
                            ) : null}
                        </div>
                    </div>
                    <div className="my-1 h-px bg-[var(--admin-line)]" />
                    <button
                        type="button"
                        role="menuitem"
                        className={item}
                        onClick={() => {
                            setOpen(false);
                            onAccount();
                        }}
                    >
                        <UserCircle className="size-4 text-muted-foreground" /> My account
                    </button>
                    <button
                        type="button"
                        role="menuitem"
                        className={item}
                        onClick={() => {
                            setOpen(false);
                            onAdmins();
                        }}
                    >
                        <Users className="size-4 text-muted-foreground" /> Manage admins
                    </button>
                    <button
                        type="button"
                        role="menuitem"
                        className={item}
                        onClick={() => setTheme(isDark ? "light" : "dark")}
                    >
                        {isDark ? (
                            <Sun className="size-4 text-muted-foreground" />
                        ) : (
                            <Moon className="size-4 text-muted-foreground" />
                        )}
                        {isDark ? "Light mode" : "Dark mode"}
                    </button>
                    <div className="my-1 h-px bg-[var(--admin-line)]" />
                    <button
                        type="button"
                        role="menuitem"
                        className={cn(item, "text-[#b4372e] hover:bg-red-500/[0.06] dark:text-[#e5675e]")}
                        onClick={() => {
                            setOpen(false);
                            onSignOut();
                        }}
                    >
                        <LogOut className="size-4" /> Sign out
                    </button>
                </div>
            ) : null}
        </div>
    );
}
