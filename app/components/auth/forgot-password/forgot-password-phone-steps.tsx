import Link from "next/link";
import { useMemo, type MutableRefObject } from "react";
import { IconEye, IconEyeSlash, IconLock } from "@/app/components/auth/auth-icons";
import { inputPassword } from "@/app/components/auth/auth-input-classes";
import { PasswordRequirements } from "@/app/components/auth/password-requirements";
import { isPasswordValid } from "@/lib/password-requirements";
import { AuthBrand } from "@/app/components/brand-mark";

const panelClass =
  "relative flex flex-1 flex-col justify-center px-6 pb-12 pt-8 sm:px-10 lg:justify-start lg:px-16 lg:pb-16 lg:pt-14 xl:px-24";
const primaryButton =
  "w-full flex items-center justify-center gap-2 rounded-full bg-gradient-to-br from-[#003527] to-[#064e3b] py-3.5 text-[15px] font-semibold text-white shadow-[0_16px_40px_-12px_rgba(0,53,39,0.35)] transition-[filter] hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60 dark:shadow-[0_16px_40px_-12px_rgba(0,0,0,0.6)]";

export function maskPhone(phone: string): string {
  const t = phone.replace(/\s+/g, "");
  const normalized = t.startsWith("0") ? `+233${t.slice(1)}` : t;
  if (normalized.length < 8) return normalized;
  return `${normalized.slice(0, 4)}****${normalized.slice(-4)}`;
}

function Spinner() {
  return (
    <svg className="size-5 animate-spin" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}

function ErrorBox({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <div role="alert" className="rounded-xl bg-red-500/10 p-4 text-[13px] font-medium text-red-600 dark:text-red-400">
      {message}
    </div>
  );
}

type CodeStepProps = {
  phone: string;
  devCode?: string | null;
  otp: string[];
  otpRefs: MutableRefObject<(HTMLInputElement | null)[]>;
  resendSeconds: number;
  isSubmitting: boolean;
  apiError: string | null;
  onOtpDigit: (index: number, value: string) => void;
  onOtpPaste: (e: React.ClipboardEvent<HTMLFormElement>) => void;
  onVerify: (e: React.FormEvent) => void;
  onResend: () => void;
  onChangeNumber: () => void;
};

/** Step 2: type the 6-digit code that came by SMS. */
export function ForgotPasswordCodeStep({
  phone,
  devCode,
  otp,
  otpRefs,
  resendSeconds,
  isSubmitting,
  apiError,
  onOtpDigit,
  onOtpPaste,
  onVerify,
  onResend,
  onChangeNumber,
}: CodeStepProps) {
  const complete = otp.join("").length === 6;

  return (
    <div className={panelClass}>
      <div className="mx-auto w-full max-w-[460px] rounded-[28px] border border-[#bfc9c3]/40 bg-white/75 p-6 shadow-[0_30px_80px_-30px_rgba(0,53,39,0.35)] backdrop-blur-xl sm:p-9 dark:border-white/[0.08] dark:bg-[#0f1412]/80 dark:shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)]">
        <AuthBrand linked={false} />

        <p className="text-[13px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
          Confirm it&apos;s you
        </p>
        <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
          Enter the code
        </h2>
        <p className="mt-2 text-[15px] text-muted-foreground">
          If an account uses{" "}
          <span className="font-medium text-foreground">{maskPhone(phone)}</span>, we sent a
          6-digit code to it by SMS. Type it below to confirm the account is yours.
        </p>

        {devCode ? (
          <p className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-[13px] text-amber-800 dark:text-amber-300">
            Development mode: your code is <span className="font-semibold tabular-nums">{devCode}</span>
          </p>
        ) : null}

        <form onSubmit={onVerify} onPaste={onOtpPaste} className="mt-8 space-y-6 sm:mt-9">
          <div>
            <p id="reset-otp-label" className="mb-3 text-[13px] font-medium text-muted-foreground">
              Confirmation code
            </p>
            <div className="flex justify-between gap-2 sm:gap-3" role="group" aria-labelledby="reset-otp-label">
              {otp.map((digit, i) => (
                <input
                  key={i}
                  ref={(el) => {
                    otpRefs.current[i] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={i === 0 ? "one-time-code" : "off"}
                  aria-label={`Digit ${i + 1}`}
                  maxLength={1}
                  value={digit}
                  onChange={(e) => onOtpDigit(i, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Backspace" && !otp[i] && i > 0) {
                      otpRefs.current[i - 1]?.focus();
                    }
                  }}
                  className="aspect-square w-full max-w-[3.25rem] rounded-xl border border-[#bfc9c3]/35 bg-surface-card text-center text-xl font-semibold tabular-nums text-foreground outline-none transition-[box-shadow,border-color] focus:border-[#95d3ba] focus:ring-2 focus:ring-[#95d3ba]/25 dark:border-white/[0.12] dark:bg-[#171717] sm:max-w-none sm:flex-1"
                />
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={onResend}
              disabled={resendSeconds > 0}
              className="text-left text-[14px] font-medium text-[#006c49] transition-opacity hover:underline disabled:cursor-not-allowed disabled:opacity-40 disabled:no-underline dark:text-[#6ffbbe]"
            >
              {resendSeconds > 0 ? `Resend code in ${resendSeconds}s` : "Resend code"}
            </button>
            <button
              type="button"
              onClick={onChangeNumber}
              className="text-left text-[14px] font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline sm:text-right"
            >
              Use a different number
            </button>
          </div>

          <ErrorBox message={apiError} />

          <button type="submit" disabled={!complete || isSubmitting} className={primaryButton}>
            {isSubmitting ? (
              <>
                <Spinner />
                Checking…
              </>
            ) : (
              "Confirm code"
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

type NewPasswordStepProps = {
  password: string;
  setPassword: (v: string) => void;
  confirmPassword: string;
  setConfirmPassword: (v: string) => void;
  showPassword: boolean;
  setShowPassword: (v: boolean | ((s: boolean) => boolean)) => void;
  isSubmitting: boolean;
  apiError: string | null;
  onSubmit: (e: React.FormEvent) => void;
};

/** Step 3: choose the new password. */
export function ForgotPasswordNewPasswordStep({
  password,
  setPassword,
  confirmPassword,
  setConfirmPassword,
  showPassword,
  setShowPassword,
  isSubmitting,
  apiError,
  onSubmit,
}: NewPasswordStepProps) {
  const valid = useMemo(() => isPasswordValid(password), [password]);
  const mismatch = confirmPassword.length > 0 && confirmPassword !== password;

  return (
    <div className={panelClass}>
      <div className="mx-auto w-full max-w-[460px] rounded-[28px] border border-[#bfc9c3]/40 bg-white/75 p-6 shadow-[0_30px_80px_-30px_rgba(0,53,39,0.35)] backdrop-blur-xl sm:p-9 dark:border-white/[0.08] dark:bg-[#0f1412]/80 dark:shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)]">
        <AuthBrand linked={false} />

        <p className="text-[13px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
          Code confirmed
        </p>
        <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
          Create a new password
        </h2>
        <p className="mt-2 text-[15px] text-muted-foreground">
          Choose a new password for your account. You will use it the next time you sign in.
        </p>

        <form onSubmit={onSubmit} className="mt-8 space-y-4 sm:mt-9" noValidate>
          <ErrorBox message={apiError} />

          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground">
              <IconLock className="size-[1.125rem]" />
            </span>
            <label htmlFor="new-password" className="sr-only">
              New password
            </label>
            <input
              id="new-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="New password"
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
              {showPassword ? <IconEyeSlash className="size-5" /> : <IconEye className="size-5" />}
            </button>
          </div>

          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground">
              <IconLock className="size-[1.125rem]" />
            </span>
            <label htmlFor="confirm-new-password" className="sr-only">
              Confirm new password
            </label>
            <input
              id="confirm-new-password"
              name="confirmPassword"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={inputPassword}
              required
            />
          </div>
          {mismatch ? (
            <p className="text-[13px] text-red-600 dark:text-red-400">Passwords do not match</p>
          ) : null}

          <PasswordRequirements password={password} showWhenEmpty />

          <button
            type="submit"
            disabled={!valid || mismatch || !confirmPassword || isSubmitting}
            className={`${primaryButton} mt-2`}
          >
            {isSubmitting ? (
              <>
                <Spinner />
                Saving…
              </>
            ) : (
              "Save new password"
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

/** Step 4: done. */
export function ForgotPasswordDoneStep({ signInHref }: { signInHref: string }) {
  return (
    <div className={panelClass}>
      <div className="mx-auto w-full max-w-[460px] rounded-[28px] border border-[#bfc9c3]/40 bg-white/75 p-6 shadow-[0_30px_80px_-30px_rgba(0,53,39,0.35)] backdrop-blur-xl sm:p-9 dark:border-white/[0.08] dark:bg-[#0f1412]/80 dark:shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)]">
        <AuthBrand linked={false} />
        <p className="text-[13px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
          All set
        </p>
        <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
          Password changed
        </h2>
        <p className="mt-2 text-[15px] text-muted-foreground">
          Your new password is saved. Sign in with it now.
        </p>
        <Link href={signInHref} className={`${primaryButton} mt-8`}>
          Go to sign in
        </Link>
      </div>
    </div>
  );
}
