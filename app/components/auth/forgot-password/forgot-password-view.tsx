"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ThemeToggle } from "@/app/components/theme-toggle";
import { AuthSplitVisual } from "@/app/components/auth/auth-split-visual";
import {
  ForgotPasswordRequestForm,
  type ResetAccountType,
  type ResetMethod,
} from "./forgot-password-request-form";
import { ForgotPasswordSentPanel } from "./forgot-password-sent-panel";
import {
  ForgotPasswordCodeStep,
  ForgotPasswordDoneStep,
  ForgotPasswordNewPasswordStep,
} from "./forgot-password-phone-steps";

const SPLIT_IMAGE_LIGHT = "/landing/order-light.png";
const SPLIT_IMAGE_DARK = "/landing/order-pos.png";
const SECURITY_IMAGE_LIGHT = "/landing/security-light.png";
const SECURITY_IMAGE_DARK = "/landing/security-dark.png";

/**
 * request    — choose account type (and email or phone for owners)
 * email-sent — owners by email: link sent
 * code       — phone: type the SMS code
 * password   — phone: choose the new password
 * done       — phone: password saved
 */
type Step = "request" | "email-sent" | "code" | "password" | "done";

const emptyOtp = () => Array(6).fill("") as string[];

function maskEmail(raw: string): string {
  const t = raw.trim();
  const at = t.indexOf("@");
  if (at <= 0) return t || "your email";
  const local = t.slice(0, at);
  const domain = t.slice(at + 1);
  if (!domain) return t;
  const localMasked =
    local.length <= 2
      ? `${local[0] ?? "?"}••`
      : `${local.slice(0, 2)}•••`;
  return `${localMasked}@${domain}`;
}

function signInHrefFor(type: ResetAccountType): string {
  return type === "owner" ? "/login" : `/login?as=${type}`;
}

export function ForgotPasswordView({
  initialType = "owner",
}: {
  initialType?: ResetAccountType;
}) {
  const [step, setStep] = useState<Step>("request");
  const [accountType, setAccountType] = useState<ResetAccountType>(initialType);
  const [method, setMethod] = useState<ResetMethod>(
    initialType === "owner" ? "email" : "phone",
  );
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const [otp, setOtp] = useState<string[]>(emptyOtp);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [resetToken, setResetToken] = useState("");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [resendSeconds, setResendSeconds] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const maskedEmail = useMemo(() => maskEmail(email), [email]);
  const byEmail = accountType === "owner" && method === "email";
  const signInHref = signInHrefFor(accountType);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const id = window.setInterval(() => {
      setResendSeconds((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [resendSeconds]);

  function handleAccountTypeChange(type: ResetAccountType) {
    setAccountType(type);
    setMethod(type === "owner" ? method : "phone");
    setApiError(null);
  }

  function handleMethodChange(next: ResetMethod) {
    setMethod(next);
    setApiError(null);
  }

  async function sendEmailLink(): Promise<boolean> {
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim() }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setApiError(
        typeof data.error === "string"
          ? data.error
          : "Something went wrong. Please check your email and try again.",
      );
      return false;
    }
    return true;
  }

  async function sendSmsCode(): Promise<boolean> {
    const res = await fetch("/api/auth/password-reset/send-code", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accountType, phone: phone.trim() }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setApiError(
        typeof data.error === "string" ? data.error : "Could not send the code. Please try again.",
      );
      return false;
    }
    setDevCode(typeof data._devCode === "string" ? data._devCode : null);
    return true;
  }

  async function handleRequestSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isSubmitting) return;
    if (byEmail ? !email.trim() : !phone.trim()) return;

    setIsSubmitting(true);
    setApiError(null);
    try {
      const ok = byEmail ? await sendEmailLink() : await sendSmsCode();
      if (!ok) return;
      setResendSeconds(30);
      if (byEmail) {
        setStep("email-sent");
      } else {
        setOtp(emptyOtp());
        setStep("code");
        window.setTimeout(() => otpRefs.current[0]?.focus(), 100);
      }
    } catch {
      setApiError("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResend() {
    if (resendSeconds > 0) return;
    setResendSeconds(30);
    setApiError(null);
    try {
      if (byEmail) {
        await sendEmailLink();
      } else {
        setOtp(emptyOtp());
        otpRefs.current[0]?.focus();
        await sendSmsCode();
      }
    } catch {
      /* ignore */
    }
  }

  function handleOtpDigit(index: number, value: string) {
    const digit = value.replace(/\D/g, "").slice(-1);
    setOtp((prev) => {
      const next = [...prev];
      next[index] = digit;
      return next;
    });
    if (digit && index < 5) {
      window.requestAnimationFrame(() => otpRefs.current[index + 1]?.focus());
    }
  }

  function handleOtpPaste(e: React.ClipboardEvent<HTMLFormElement>) {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    setOtp(Array.from({ length: 6 }, (_, i) => pasted[i] ?? ""));
    otpRefs.current[Math.min(pasted.length, 5)]?.focus();
  }

  async function handleVerifyCode(e: React.FormEvent) {
    e.preventDefault();
    const code = otp.join("");
    if (code.length !== 6 || isSubmitting) return;

    setIsSubmitting(true);
    setApiError(null);
    try {
      const res = await fetch("/api/auth/password-reset/verify-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountType, phone: phone.trim(), code }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || typeof data.resetToken !== "string") {
        setApiError(typeof data.error === "string" ? data.error : "That code did not work.");
        setOtp(emptyOtp());
        otpRefs.current[0]?.focus();
        return;
      }
      setResetToken(data.resetToken);
      setPassword("");
      setConfirmPassword("");
      setStep("password");
    } catch {
      setApiError("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSavePassword(e: React.FormEvent) {
    e.preventDefault();
    if (isSubmitting) return;
    if (password !== confirmPassword) {
      setApiError("Passwords do not match");
      return;
    }

    setIsSubmitting(true);
    setApiError(null);
    try {
      const res = await fetch("/api/auth/password-reset/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resetToken, newPassword: password, confirmPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setApiError(typeof data.error === "string" ? data.error : "Could not save the new password.");
        return;
      }
      setResetToken("");
      setPassword("");
      setConfirmPassword("");
      setStep("done");
    } catch {
      setApiError("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function backToRequest() {
    setStep("request");
    setOtp(emptyOtp());
    setDevCode(null);
    setApiError(null);
  }

  const onRequestStep = step === "request";

  return (
    <div className="relative min-h-screen">
      <div className="absolute right-4 top-4 z-30 flex items-center gap-2 sm:right-6 sm:top-6">
        <ThemeToggle />
      </div>

      <div className="flex min-h-screen flex-col lg:flex-row">
        <AuthSplitVisual
          lightSrc={onRequestStep ? SPLIT_IMAGE_LIGHT : SECURITY_IMAGE_LIGHT}
          darkSrc={onRequestStep ? SPLIT_IMAGE_DARK : SECURITY_IMAGE_DARK}
          alt={onRequestStep ? "VentraPOS checkout and orders preview" : "Secure password reset"}
          subtitle={
            onRequestStep
              ? "We’ll help you get back to selling in no time."
              : "Bank-grade security for your business data."
          }
        />

        {step === "request" ? (
          <ForgotPasswordRequestForm
            accountType={accountType}
            onAccountTypeChange={handleAccountTypeChange}
            method={method}
            onMethodChange={handleMethodChange}
            email={email}
            setEmail={setEmail}
            phone={phone}
            setPhone={setPhone}
            signInHref={signInHref}
            isSubmitting={isSubmitting}
            apiError={apiError}
            onSubmit={handleRequestSubmit}
          />
        ) : step === "email-sent" ? (
          <ForgotPasswordSentPanel
            email={email}
            maskedEmail={maskedEmail}
            resendSeconds={resendSeconds}
            onResend={handleResend}
            onUseDifferentEmail={backToRequest}
          />
        ) : step === "code" ? (
          <ForgotPasswordCodeStep
            phone={phone}
            devCode={devCode}
            otp={otp}
            otpRefs={otpRefs}
            resendSeconds={resendSeconds}
            isSubmitting={isSubmitting}
            apiError={apiError}
            onOtpDigit={handleOtpDigit}
            onOtpPaste={handleOtpPaste}
            onVerify={handleVerifyCode}
            onResend={handleResend}
            onChangeNumber={backToRequest}
          />
        ) : step === "password" ? (
          <ForgotPasswordNewPasswordStep
            password={password}
            setPassword={setPassword}
            confirmPassword={confirmPassword}
            setConfirmPassword={setConfirmPassword}
            showPassword={showPassword}
            setShowPassword={setShowPassword}
            isSubmitting={isSubmitting}
            apiError={apiError}
            onSubmit={handleSavePassword}
          />
        ) : (
          <ForgotPasswordDoneStep signInHref={signInHref} />
        )}
      </div>
    </div>
  );
}
