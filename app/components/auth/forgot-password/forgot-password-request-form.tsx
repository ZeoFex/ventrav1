import Link from "next/link";
import { Phone } from "lucide-react";
import { IconEnvelope } from "@/app/components/auth/auth-icons";
import { inputBase } from "@/app/components/auth/auth-input-classes";
import { AuthBrand } from "@/app/components/brand-mark";

export type ResetAccountType = "owner" | "staff" | "customer";
export type ResetMethod = "email" | "phone";

type ForgotPasswordRequestFormProps = {
  accountType: ResetAccountType;
  onAccountTypeChange: (type: ResetAccountType) => void;
  method: ResetMethod;
  onMethodChange: (method: ResetMethod) => void;
  email: string;
  setEmail: (v: string) => void;
  phone: string;
  setPhone: (v: string) => void;
  signInHref: string;
  isSubmitting?: boolean;
  apiError?: string | null;
  onSubmit: (e: React.FormEvent) => void;
};

export function ForgotPasswordRequestForm({
  accountType,
  onAccountTypeChange,
  method,
  onMethodChange,
  email,
  setEmail,
  phone,
  setPhone,
  signInHref,
  isSubmitting,
  apiError,
  onSubmit,
}: ForgotPasswordRequestFormProps) {
  const isOwner = accountType === "owner";
  const byEmail = isOwner && method === "email";
  const value = byEmail ? email : phone;

  return (
    <div className="relative flex flex-1 flex-col justify-center px-6 pb-12 pt-8 sm:px-10 lg:justify-start lg:px-16 lg:pb-16 lg:pt-14 xl:px-24">
      <div className="mx-auto w-full max-w-[460px] rounded-[28px] border border-[#bfc9c3]/40 bg-white/75 p-6 shadow-[0_30px_80px_-30px_rgba(0,53,39,0.35)] backdrop-blur-xl sm:p-9 dark:border-white/[0.08] dark:bg-[#0f1412]/80 dark:shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)]">
        {/* Mobile Brand Header */}
        <AuthBrand />

        <p className="text-[13px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
          Account recovery
        </p>
        <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
          Reset your password
        </h2>
        <p className="mt-2 text-[15px] text-muted-foreground">
          {byEmail
            ? "Enter the email you use for VentraPOS. We'll send a link to reset your password."
            : "Enter the phone number you registered with. We'll text you a code to confirm the account is yours, then you can choose a new password."}
        </p>

        <div className="mt-6">
          <label htmlFor="reset-account-type" className="mb-2 block text-[13px] font-medium text-muted-foreground">
            My account is
          </label>
          <select
            id="reset-account-type"
            value={accountType}
            onChange={(e) => onAccountTypeChange(e.target.value as ResetAccountType)}
            className="w-full rounded-xl border border-[#bfc9c3]/35 bg-surface-card px-3.5 py-2.5 text-[14px] text-foreground outline-none transition-[box-shadow,border-color] focus:border-[#95d3ba] focus:ring-2 focus:ring-[#95d3ba]/25 dark:border-white/[0.12] dark:bg-[#171717]"
          >
            <option value="owner">Owner</option>
            <option value="staff">Staff</option>
            <option value="customer">Customer</option>
          </select>
        </div>

        {isOwner ? (
          <fieldset className="mt-4">
            <legend className="mb-2 block text-[13px] font-medium text-muted-foreground">
              Verify with
            </legend>
            <div className="grid grid-cols-2 gap-2" role="radiogroup">
              {(["email", "phone"] as const).map((option) => {
                const selected = method === option;
                return (
                  <button
                    key={option}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => onMethodChange(option)}
                    className={`rounded-xl border px-3 py-2.5 text-[14px] font-medium transition-colors ${
                      selected
                        ? "border-[#006c49] bg-[#006c49]/10 text-[#003527] dark:border-[#6ffbbe] dark:bg-[#6ffbbe]/10 dark:text-[#6ffbbe]"
                        : "border-[#bfc9c3]/35 bg-surface-card text-muted-foreground hover:text-foreground dark:border-white/[0.12] dark:bg-[#171717]"
                    }`}
                  >
                    {option === "email" ? "Email" : "Phone number"}
                  </button>
                );
              })}
            </div>
          </fieldset>
        ) : null}

        <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
          {apiError && (
            <div role="alert" className="rounded-xl bg-red-500/10 p-4 text-[13px] font-medium text-red-600 dark:text-red-400">
              {apiError}
            </div>
          )}

          {byEmail ? (
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground">
                <IconEnvelope className="size-[1.125rem]" />
              </span>
              <label htmlFor="forgot-email" className="sr-only">
                Work email
              </label>
              <input
                id="forgot-email"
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
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground">
                <Phone className="size-[1.125rem]" />
              </span>
              <label htmlFor="forgot-phone" className="sr-only">
                Phone number
              </label>
              <input
                id="forgot-phone"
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

          <button
            type="submit"
            disabled={!value.trim() || isSubmitting}
            className="w-full flex items-center justify-center gap-2 rounded-full bg-gradient-to-br from-[#003527] to-[#064e3b] py-3.5 text-[15px] font-semibold text-white shadow-[0_16px_40px_-12px_rgba(0,53,39,0.35)] transition-[filter] hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60 dark:shadow-[0_16px_40px_-12px_rgba(0,0,0,0.6)]"
          >
            {isSubmitting ? (
              <>
                <svg className="size-5 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Sending…
              </>
            ) : byEmail ? (
              "Send reset link"
            ) : (
              "Send code by SMS"
            )}
          </button>
        </form>

        <p className="mt-8 text-center text-[14px] text-muted-foreground">
          Remember your password?{" "}
          <Link
            href={signInHref}
            className="font-semibold text-[#006c49] hover:underline dark:text-[#6ffbbe]"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
