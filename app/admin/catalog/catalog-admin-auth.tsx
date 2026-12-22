"use client";

import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { ThemeToggle } from "@/app/components/theme-toggle";
import { AuthBackdrop } from "@/app/components/auth/auth-backdrop";
import { AuthSplitVisual } from "@/app/components/auth/auth-split-visual";
import { inputBase, inputPassword } from "@/app/components/auth/auth-input-classes";
import {
    IconEnvelope,
    IconEye,
    IconEyeSlash,
    IconLock,
    IconUser,
} from "@/app/components/auth/auth-icons";

type SetupState = {
    configured: boolean;
    canBootstrap: boolean;
    hasAccounts: boolean;
} | null;

type Props = {
    onAuthenticated: (token: string) => void;
};

export function CatalogAdminAuth({ onAuthenticated }: Props) {
    const [setup, setSetup] = useState<SetupState>(null);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);
    const [showPassword, setShowPassword] = useState(false);

    useEffect(() => {
        void fetch("/api/superadmin/auth/setup")
            .then((r) => r.json())
            .then((data: SetupState) => {
                setSetup(data);
            })
            .catch(() => setSetup({ configured: false, canBootstrap: false, hasAccounts: false }));
    }, []);

    const login = async (loginEmail: string, loginPassword: string) => {
        const res = await fetch("/api/superadmin/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: loginEmail.trim(), password: loginPassword }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
        onAuthenticated(data.accessToken as string);
    };

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        setSuccess(null);
        try {
            await login(email, password);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Login failed");
        } finally {
            setLoading(false);
            setPassword("");
        }
    };

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setSuccess(null);

        if (password.length < 12) {
            setError("Password must be at least 12 characters.");
            return;
        }
        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        setLoading(true);
        try {
            const res = await fetch("/api/superadmin/accounts", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: email.trim(),
                    password,
                    firstName: firstName.trim(),
                    lastName: lastName.trim() || undefined,
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);

            setSuccess("Account created. Signing you in…");
            await login(email, password);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to create account");
            setLoading(false);
            setPassword("");
            setConfirmPassword("");
        }
    };

    const showRegister = setup?.canBootstrap === true;
    const passwordType = showPassword ? "text" : "password";

    const eyeButton = (
        <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-surface-elevated hover:text-foreground dark:hover:bg-[#262626]"
            aria-label={showPassword ? "Hide password" : "Show password"}
        >
            {showPassword ? <IconEyeSlash className="size-5" /> : <IconEye className="size-5" />}
        </button>
    );

    const submitLabel = showRegister ? "Create admin account" : "Sign in to admin";
    const busyLabel = showRegister ? "Creating account…" : "Signing in…";

    return (
        <div className="relative min-h-screen">
            <AuthBackdrop />
            <div className="absolute right-4 top-4 z-30 flex items-center gap-2 sm:right-6 sm:top-6">
                <ThemeToggle />
            </div>

            <div className="flex min-h-screen flex-col lg:flex-row">
                <AuthSplitVisual subtitle="One console for every VentraPOS shop." />

                <div className="relative flex flex-1 flex-col justify-center px-6 pb-12 pt-8 sm:px-10 lg:justify-start lg:px-16 lg:pb-16 lg:pt-14 xl:px-24">
                    <div className="mx-auto w-full max-w-[460px] rounded-[28px] border border-[#bfc9c3]/40 bg-white/75 p-6 shadow-[0_30px_80px_-30px_rgba(0,53,39,0.35)] backdrop-blur-xl sm:p-9 dark:border-white/[0.08] dark:bg-[#0f1412]/80 dark:shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)]">
                        <p className="flex items-center gap-1.5 text-[13px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                            <ShieldCheck className="size-4 text-[#006c49] dark:text-[#6ffbbe]" aria-hidden />
                            Platform admin
                        </p>
                        <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
                            {showRegister ? "Set up the admin console" : "Welcome back"}
                        </h2>
                        <p className="mt-2 text-[15px] text-muted-foreground">
                            {showRegister
                                ? "Create the first admin account to get started."
                                : "Sign in to manage shops, subscriptions and the product catalog."}
                        </p>

                        {setup === null ? (
                            <div className="mt-8 flex items-center justify-center gap-2 py-8 text-[14px] text-muted-foreground">
                                <Spinner />
                                Checking admin setup…
                            </div>
                        ) : !setup.configured ? (
                            <div className="mt-8 rounded-xl bg-red-500/10 p-4 text-[13px] font-medium text-red-600 dark:text-red-400">
                                Admin sign-in is not configured on this server. Ask your developer to
                                set <code className="text-xs">SUPERADMIN_JWT_SECRET</code> in the
                                environment.
                            </div>
                        ) : (
                            <form
                                onSubmit={showRegister ? handleRegister : handleLogin}
                                className="mt-8 space-y-4 sm:mt-9"
                                noValidate
                            >
                                {error ? (
                                    <div
                                        className="rounded-xl bg-red-500/10 p-4 text-[13px] font-medium text-red-600 dark:text-red-400"
                                        role="alert"
                                    >
                                        {error}
                                    </div>
                                ) : null}
                                {success ? (
                                    <div className="rounded-xl bg-emerald-500/10 p-4 text-[13px] font-medium text-emerald-700 dark:text-emerald-300">
                                        {success}
                                    </div>
                                ) : null}

                                {showRegister ? (
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <Field icon={<IconUser className="size-[1.125rem]" />} label="First name">
                                            <input
                                                value={firstName}
                                                onChange={(e) => setFirstName(e.target.value)}
                                                required
                                                autoComplete="given-name"
                                                placeholder="First name"
                                                className={inputBase}
                                            />
                                        </Field>
                                        <Field icon={<IconUser className="size-[1.125rem]" />} label="Last name">
                                            <input
                                                value={lastName}
                                                onChange={(e) => setLastName(e.target.value)}
                                                autoComplete="family-name"
                                                placeholder="Last name"
                                                className={inputBase}
                                            />
                                        </Field>
                                    </div>
                                ) : null}

                                <Field icon={<IconEnvelope className="size-[1.125rem]" />} label="Email">
                                    <input
                                        type="email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        required
                                        autoComplete={showRegister ? "email" : "username"}
                                        placeholder="Admin email"
                                        className={inputBase}
                                    />
                                </Field>

                                <Field icon={<IconLock className="size-[1.125rem]" />} label="Password" trailing={eyeButton}>
                                    <input
                                        type={passwordType}
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        required
                                        minLength={showRegister ? 12 : undefined}
                                        autoComplete={showRegister ? "new-password" : "current-password"}
                                        placeholder={showRegister ? "Password (at least 12 characters)" : "Password"}
                                        className={inputPassword}
                                    />
                                </Field>

                                {showRegister ? (
                                    <Field icon={<IconLock className="size-[1.125rem]" />} label="Confirm password">
                                        <input
                                            type={passwordType}
                                            value={confirmPassword}
                                            onChange={(e) => setConfirmPassword(e.target.value)}
                                            required
                                            autoComplete="new-password"
                                            placeholder="Confirm password"
                                            className={inputPassword}
                                        />
                                    </Field>
                                ) : null}

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="!mt-6 w-full rounded-full bg-gradient-to-br from-[#003527] to-[#064e3b] py-3.5 text-[15px] font-semibold text-white shadow-[0_16px_40px_-12px_rgba(0,53,39,0.35)] transition-[filter] hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60 dark:shadow-[0_16px_40px_-12px_rgba(0,0,0,0.6)]"
                                >
                                    {loading ? (
                                        <span className="flex items-center justify-center gap-2">
                                            <Spinner />
                                            {busyLabel}
                                        </span>
                                    ) : (
                                        submitLabel
                                    )}
                                </button>
                            </form>
                        )}

                        <p className="mt-8 flex items-center justify-center gap-2 text-center text-[13px] text-muted-foreground">
                            <IconLock className="size-4" />
                            Restricted to VentraPOS platform admins
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}

function Field({
    icon,
    label,
    trailing,
    children,
}: {
    icon: React.ReactNode;
    label: string;
    trailing?: React.ReactNode;
    children: React.ReactNode;
}) {
    return (
        <label className="relative block">
            <span className="sr-only">{label}</span>
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground">
                {icon}
            </span>
            {children}
            {trailing}
        </label>
    );
}

function Spinner() {
    return (
        <svg className="size-5 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden>
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
    );
}
