import Link from "next/link";
import {
  IconEnvelope,
  IconEye,
  IconEyeSlash,
  IconLock,
} from "@/app/components/auth/auth-icons";
import { inputBase, inputPassword } from "@/app/components/auth/auth-input-classes";
import { GHANA_REGIONS } from "@/app/components/onboarding/constants";
import { AuthBrand } from "@/app/components/brand-mark";

export type LoginType = "owner" | "staff" | "customer";
export type CustomerAccountMode = "signin" | "create";

type LoginFormProps = {
  loginType: LoginType;
  onLoginTypeChange: (type: LoginType) => void;
  email: string;
  setEmail: (v: string) => void;
  phone: string;
  setPhone: (v: string) => void;
  password: string;
  setPassword: (v: string) => void;
  showPassword: boolean;
  setShowPassword: (v: boolean | ((s: boolean) => boolean)) => void;
  rememberDevice: boolean;
  setRememberDevice: (v: boolean) => void;
  accountMode: CustomerAccountMode;
  onAccountModeChange: (mode: CustomerAccountMode) => void;
  region: string;
  setRegion: (v: string) => void;
  accountName: string;
  setAccountName: (v: string) => void;
  confirmPassword: string;
  setConfirmPassword: (v: string) => void;
  isSubmitting?: boolean;
  apiError?: string | null;
  onSubmit: (e: React.FormEvent) => void;
};

export function LoginForm({
  loginType,
  onLoginTypeChange,
  email,
  setEmail,
  phone,
  setPhone,
  password,
  setPassword,
  showPassword,
  setShowPassword,
  rememberDevice,
  setRememberDevice,
  accountMode,
  onAccountModeChange,
  region,
  setRegion,
  accountName,
  setAccountName,
  confirmPassword,
  setConfirmPassword,
  isSubmitting,
  apiError,
  onSubmit,
}: LoginFormProps) {
  const isOwner = loginType === "owner";
  const isCustomer = loginType === "customer";
  const isCreating = isCustomer && accountMode === "create";

  return (
    <div className="relative flex flex-1 flex-col justify-center px-6 pb-12 pt-8 sm:px-10 lg:justify-start lg:px-16 lg:pb-16 lg:pt-14 xl:px-24">
      <div className="mx-auto w-full max-w-[460px] rounded-[28px] border border-[#bfc9c3]/40 bg-white/75 p-6 shadow-[0_30px_80px_-30px_rgba(0,53,39,0.35)] backdrop-blur-xl sm:p-9 dark:border-white/[0.08] dark:bg-[#0f1412]/80 dark:shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)]">
        <AuthBrand />

        <p className="text-[13px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
          Welcome back
        </p>
        <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
          Sign in to VentraPOS
        </h2>
        <p className="mt-2 text-[15px] text-muted-foreground">
          {isOwner
            ? "Sign in as the business owner with your email and password."
            : isCreating
              ? "Create a customer account with your name, phone number, region, and password."
              : isCustomer
                ? "Sign in as a customer with your phone number and password."
                : "Sign in as staff with the phone number and password your manager set up."}
        </p>

        <div className="mt-6">
          <label htmlFor="login-type" className="mb-2 block text-[13px] font-medium text-muted-foreground">
            I am signing in as
          </label>
          <select
            id="login-type"
            value={loginType}
            onChange={(e) => onLoginTypeChange(e.target.value as LoginType)}
            className="w-full rounded-xl border border-[#bfc9c3]/35 bg-surface-card px-3.5 py-2.5 text-[14px] text-foreground outline-none transition-[box-shadow,border-color] focus:border-[#95d3ba] focus:ring-2 focus:ring-[#95d3ba]/25 dark:border-white/[0.12] dark:bg-[#171717]"
          >
            <option value="owner">Owner</option>
            <option value="staff">Staff</option>
            <option value="customer">Customer</option>
          </select>
        </div>

        <form onSubmit={onSubmit} className="mt-8 space-y-4 sm:mt-9" noValidate>
          {apiError && (
            <div className="rounded-xl bg-red-500/10 p-4 text-[13px] font-medium text-red-600 dark:text-red-400">
              {apiError}
            </div>
          )}

          {isCreating ? (
            <div>
              <label htmlFor="customer-name" className="sr-only">
                Your name
              </label>
              <input
                id="customer-name"
                name="name"
                type="text"
                autoComplete="name"
                placeholder="Your name (printed on your receipts)"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                maxLength={80}
                className={inputBase}
                required
                data-no-emoji
              />
            </div>
          ) : null}

          {isOwner ? (
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground">
                <IconEnvelope className="size-[1.125rem]" />
              </span>
              <label htmlFor="login-email" className="sr-only">
                Work email
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="Work email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputBase}
                required
              />
            </div>
          ) : (
            <div>
              <label htmlFor="login-phone" className="sr-only">
                Phone number
              </label>
              <input
                id="login-phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                placeholder="Phone number (e.g. 0244123456)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={inputBase}
                required
              />
            </div>
          )}

          {isCreating ? (
            <label className="block">
              <span className="mb-2 block text-[13px] font-medium text-muted-foreground">Region</span>
              <select
                id="customer-region"
                required
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full rounded-xl border border-[#bfc9c3]/35 bg-surface-card px-3.5 py-2.5 text-[14px] text-foreground outline-none transition-[box-shadow,border-color] focus:border-[#95d3ba] focus:ring-2 focus:ring-[#95d3ba]/25 dark:border-white/[0.12] dark:bg-[#171717]"
              >
                <option value="">Select your region</option>
                {GHANA_REGIONS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          <div>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground">
                <IconLock className="size-[1.125rem]" />
              </span>
              <label htmlFor="login-password" className="sr-only">
                Password
              </label>
              <input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputPassword}
                required
              />
              <button
                type="button"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-surface-elevated hover:text-foreground dark:hover:bg-[#262626]"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <IconEyeSlash className="size-5" />
                ) : (
                  <IconEye className="size-5" />
                )}
              </button>
            </div>
            {isCreating ? (
              <div className="relative mt-3">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground">
                  <IconLock className="size-[1.125rem]" />
                </span>
                <label htmlFor="customer-confirm-password" className="sr-only">
                  Confirm password
                </label>
                <input
                  id="customer-confirm-password"
                  name="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Confirm password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={inputPassword}
                  required
                />
              </div>
            ) : null}
            {!isCreating && (
              <div
                className={`mt-3 flex flex-wrap items-center gap-2 ${isOwner ? "justify-between" : "justify-end"}`}
              >
                {isOwner && (
                  <label className="flex cursor-pointer items-center gap-2 text-[14px] text-muted-foreground">
                    <input
                      type="checkbox"
                      checked={rememberDevice}
                      onChange={(e) => setRememberDevice(e.target.checked)}
                      className="size-4 shrink-0 rounded border-[#bfc9c3]/50 text-[#003527] focus:ring-[#95d3ba] dark:border-white/20"
                    />
                    Remember this device
                  </label>
                )}
                <Link
                  href={isOwner ? "/forgot-password" : `/forgot-password?as=${loginType}`}
                  className="text-[14px] font-medium text-[#006c49] underline-offset-2 hover:underline dark:text-[#6ffbbe]"
                >
                  Forgot password?
                </Link>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-full bg-gradient-to-br from-[#003527] to-[#064e3b] py-3.5 text-[15px] font-semibold text-white shadow-[0_16px_40px_-12px_rgba(0,53,39,0.35)] transition-[filter] hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60 dark:shadow-[0_16px_40px_-12px_rgba(0,0,0,0.6)]"
          >
            {isSubmitting ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="size-5 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                {isCreating ? "Creating account…" : isOwner || isCustomer ? "Signing in…" : "Continue…"}
              </span>
            ) : isCreating ? (
              "Create account"
            ) : isOwner || isCustomer ? (
              "Sign in"
            ) : (
              "Continue to verification"
            )}
          </button>
        </form>

        {isOwner && (
          <p className="mt-8 text-center text-[14px] text-muted-foreground">
            Don&apos;t have an account?{" "}
            <Link
              href="/pricing"
              className="font-semibold text-[#006c49] hover:underline dark:text-[#6ffbbe]"
            >
              Create one
            </Link>
          </p>
        )}

        {isCustomer ? (
          <p className="mt-8 text-center text-[14px] text-muted-foreground">
            <button
              type="button"
              onClick={() => onAccountModeChange(isCreating ? "signin" : "create")}
              className="font-semibold text-[#006c49] hover:underline dark:text-[#6ffbbe]"
            >
              {isCreating ? "I already have a customer account" : "Create a customer account"}
            </button>
          </p>
        ) : null}
      </div>
    </div>
  );
}
