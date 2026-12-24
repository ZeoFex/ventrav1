import Link from "next/link";
import {
  IconBuilding,
  IconEnvelope,
  IconEye,
  IconEyeSlash,
  IconLock,
  IconUser,
  CheckMini,
} from "@/app/components/auth/auth-icons";
import { inputBase, inputPassword } from "@/app/components/auth/auth-input-classes";
import { PasswordRequirements } from "@/app/components/auth/password-requirements";
import { getPlanSignupLabel, isValidPlanId, type PlanId } from "@/config/plans";
import { Gift, Phone } from "lucide-react";
import { AuthBrand } from "@/app/components/brand-mark";

type SignupAccountFormProps = {
  businessName: string;
  setBusinessName: (v: string) => void;
  fullName: string;
  setFullName: (v: string) => void;
  email: string;
  setEmail: (v: string) => void;
  phone: string;
  setPhone: (v: string) => void;
  password: string;
  setPassword: (v: string) => void;
  confirmPassword: string;
  setConfirmPassword: (v: string) => void;
  showPassword: boolean;
  setShowPassword: (v: boolean | ((s: boolean) => boolean)) => void;
  showConfirmPassword: boolean;
  setShowConfirmPassword: (v: boolean | ((s: boolean) => boolean)) => void;
  acceptTerms: boolean;
  setAcceptTerms: (v: boolean) => void;
  passwordValid: boolean;
  passwordsMatch: boolean;
  confirmHasError: boolean;
  isSubmitting: boolean;
  apiError: string | null;
  onSubmit: (e: React.FormEvent) => void;
  isPaid?: boolean;
  selectedPlan?: string;
  otpChannel: "email" | "sms";
  setOtpChannel: (v: "email" | "sms") => void;
  referral: string;
  setReferral: (v: string) => void;
};

export function SignupAccountForm({
  businessName,
  setBusinessName,
  fullName,
  setFullName,
  email,
  setEmail,
  phone,
  setPhone,
  password,
  setPassword,
  confirmPassword,
  setConfirmPassword,
  showPassword,
  setShowPassword,
  showConfirmPassword,
  setShowConfirmPassword,
  acceptTerms,
  setAcceptTerms,
  passwordValid,
  passwordsMatch,
  confirmHasError,
  isSubmitting,
  apiError,
  onSubmit,
  isPaid,
  selectedPlan,
  otpChannel,
  setOtpChannel,
  referral,
  setReferral,
}: SignupAccountFormProps) {
  const hasPhone = phone.replace(/\D/g, "").length >= 9;
  return (
    <div className="relative flex flex-1 flex-col justify-center px-6 pb-12 pt-8 sm:px-10 lg:justify-start lg:px-16 lg:pb-16 lg:pt-14 xl:px-24">
      <div className="mx-auto w-full max-w-[460px] rounded-[28px] border border-[#bfc9c3]/40 bg-white/75 p-6 shadow-[0_30px_80px_-30px_rgba(0,53,39,0.35)] backdrop-blur-xl sm:p-9 dark:border-white/[0.08] dark:bg-[#0f1412]/80 dark:shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)]">
        {/* Mobile Brand Header */}
        <AuthBrand />

        <p className="text-[13px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
          Get started
        </p>
        <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
          Create your account
        </h2>

        {selectedPlan && isValidPlanId(selectedPlan) && (
          <div className="mt-6 rounded-2xl border border-[#006c49]/20 bg-[#006c49]/5 p-4 dark:border-[#6ffbbe]/20 dark:bg-[#6ffbbe]/10">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Selected plan
            </p>
            <p className="mt-1 text-[15px] font-bold text-[#006c49] dark:text-[#6ffbbe]">
              {getPlanSignupLabel(selectedPlan as PlanId)}
            </p>
            {isPaid && (
              <p className="mt-1 text-[12px] text-muted-foreground">
                Payment received. Your plan starts once you confirm your email.
              </p>
            )}
          </div>
        )}

        <form onSubmit={onSubmit} className="mt-8 space-y-4 sm:mt-9" noValidate>
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground">
              <IconBuilding className="size-[1.125rem]" />
            </span>
            <label htmlFor="business" className="sr-only">
              Business name
            </label>
            <input
              id="business"
              name="business"
              type="text"
              autoComplete="organization"
              placeholder="Business name"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className={inputBase}
              required
            />
          </div>

          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground">
              <IconUser className="size-[1.125rem]" />
            </span>
            <label htmlFor="fullname" className="sr-only">
              Your name
            </label>
            <input
              id="fullname"
              name="fullname"
              type="text"
              autoComplete="name"
              placeholder="Your name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={inputBase}
              required
            />
          </div>

          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground">
              <IconEnvelope className="size-[1.125rem]" />
            </span>
            <label htmlFor="email" className="sr-only">
              Work email
            </label>
            <input
              id="email"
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

          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground">
              <Phone className="size-[1.125rem]" />
            </span>
            <label htmlFor="phone" className="sr-only">
              Phone number
            </label>
            <input
              id="phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              placeholder="Phone number (optional)"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (e.target.value.replace(/\D/g, "").length < 9) setOtpChannel("email");
              }}
              className={inputBase}
            />
          </div>

          <div>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground">
                <Gift className="size-[1.125rem]" />
              </span>
              <label htmlFor="referral" className="sr-only">
                Referral code or phone number (optional)
              </label>
              <input
                id="referral"
                name="referral"
                type="text"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                maxLength={32}
                placeholder="Referral code or phone number (optional)"
                value={referral}
                onChange={(e) => setReferral(e.target.value)}
                className={inputBase}
              />
            </div>
            <p className="mt-1.5 px-1 text-[12px] text-muted-foreground">
              Got a code from a VentraPOS agent, or were you sent by another shop? Enter their code or the
              shop&apos;s phone number.
            </p>
          </div>

          <fieldset>
            <legend className="mb-2 block text-[13px] font-medium text-muted-foreground">
              Send my verification code by
            </legend>
            <div className="grid grid-cols-2 gap-2" role="radiogroup">
              {(["email", "sms"] as const).map((channel) => {
                const selected = otpChannel === channel;
                const disabled = channel === "sms" && !hasPhone;
                return (
                  <button
                    key={channel}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={disabled}
                    onClick={() => setOtpChannel(channel)}
                    title={disabled ? "Add your phone number to get the code by SMS" : undefined}
                    className={`rounded-xl border px-3 py-2.5 text-[14px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                      selected
                        ? "border-[#006c49] bg-[#006c49]/10 text-[#003527] dark:border-[#6ffbbe] dark:bg-[#6ffbbe]/10 dark:text-[#6ffbbe]"
                        : "border-[#bfc9c3]/35 bg-surface-card text-muted-foreground hover:text-foreground dark:border-white/[0.12] dark:bg-[#171717]"
                    }`}
                  >
                    {channel === "email" ? "Email" : "SMS to my phone"}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground">
                <IconLock className="size-[1.125rem]" />
              </span>
              <label htmlFor="password" className="sr-only">
                Password
              </label>
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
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
            {password.length > 0 && (
              <PasswordRequirements
                password={password}
                collapseWhenValid
                collapsible={false}
              />
            )}
          </div>

          <div>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground">
                <IconLock className="size-[1.125rem]" />
              </span>
              <label htmlFor="confirmPassword" className="sr-only">
                Confirm password
              </label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Confirm password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={inputPassword}
                required
              />
              <button
                type="button"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-surface-elevated hover:text-foreground dark:hover:bg-[#262626]"
                onClick={() => setShowConfirmPassword((s) => !s)}
                aria-label={
                  showConfirmPassword
                    ? "Hide confirm password"
                    : "Show confirm password"
                }
              >
                {showConfirmPassword ? (
                  <IconEyeSlash className="size-5" />
                ) : (
                  <IconEye className="size-5" />
                )}
              </button>
            </div>
            {confirmPassword.length > 0 && (
              <p
                className={`mt-1.5 text-[13px] ${confirmHasError
                    ? "text-red-600 dark:text-red-400"
                    : passwordsMatch
                      ? "text-[#006c49] dark:text-[#6ffbbe]"
                      : "text-muted-foreground"
                  }`}
                role="status"
              >
                {confirmHasError
                  ? "Passwords do not match"
                  : passwordsMatch
                    ? "Passwords match"
                    : "Re-enter your password"}
              </p>
            )}
          </div>

          <label className="flex cursor-pointer items-start gap-3 pt-1 text-[14px] leading-snug text-muted-foreground">
            <input
              type="checkbox"
              checked={acceptTerms}
              onChange={(e) => setAcceptTerms(e.target.checked)}
              className="mt-0.5 size-4 shrink-0 rounded border-[#bfc9c3]/50 text-[#003527] focus:ring-[#95d3ba] dark:border-white/20"
              required
            />
            <span>
              I agree to the{" "}
              <Link
                href="/legal/terms"
                className="font-medium text-[#006c49] underline-offset-2 hover:underline dark:text-[#6ffbbe]"
              >
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link
                href="/legal/privacy"
                className="font-medium text-[#006c49] underline-offset-2 hover:underline dark:text-[#6ffbbe]"
              >
                Privacy Policy
              </Link>
              .
            </span>
          </label>

          {apiError && (
            <p className="rounded-xl border border-red-500/25 bg-red-500/[0.06] px-4 py-3 text-[13px] text-red-600 dark:border-red-400/25 dark:bg-red-400/[0.08] dark:text-red-400" role="alert">
              {apiError}
            </p>
          )}

          <button
            type="submit"
            disabled={!passwordValid || !passwordsMatch || !acceptTerms || isSubmitting}
            className="w-full rounded-full bg-gradient-to-br from-[#003527] to-[#064e3b] py-3.5 text-[15px] font-semibold text-white shadow-[0_16px_40px_-12px_rgba(0,53,39,0.35)] transition-[filter] hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50 dark:shadow-[0_16px_40px_-12px_rgba(0,0,0,0.6)]"
          >
            {isSubmitting ? (
              <span className="inline-flex items-center gap-2">
                <svg className="size-4 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Creating account…
              </span>
            ) : (
              "Create account"
            )}
          </button>
        </form>

        <p className="mt-8 text-center text-[14px] text-muted-foreground">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#006c49] hover:underline dark:text-[#6ffbbe]"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
