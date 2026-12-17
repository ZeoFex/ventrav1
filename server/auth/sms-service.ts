import { env } from "../config/env";
import { normalizeGhanaPhone } from "./phone-utils";

interface SendOtpSmsProps {
  to: string;
  code: string;
  /** What the code is for. Changes the wording of the SMS only. */
  purpose?: "verify" | "password_reset";
}

export async function sendOtpSms({ to, code, purpose = "verify" }: SendOtpSmsProps) {
  if (!env.AGOO_API_KEY) {
    console.warn("[SMS Service] AGOO_API_KEY not configured — SMS skipped");
    return { success: false, error: "SMS not configured" };
  }

  const phone = normalizeGhanaPhone(to);

  const message =
    purpose === "password_reset"
      ? `Your VentraPOS password reset code is: ${code}. Valid for 10 minutes. If you did not ask to reset your password, ignore this message.`
      : `Your VentraPOS verification code is: ${code}. Valid for 10 minutes. Do not share this code.`;
  const body: { to: string; message: string; senderId?: string } = {
    to: phone,
    message,
  };
  if (env.AGOO_SENDER_ID) body.senderId = env.AGOO_SENDER_ID;

  try {
    const res = await fetch("https://api.agoosms.com/v1/sms/send", {
      method: "POST",
      headers: {
        "X-API-Key": env.AGOO_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const error = await res.text();
      console.error("[SMS Service Error]:", error);
      return { success: false, error };
    }

    const data = await res.json().catch(() => ({}));
    console.log(`✅ [SMS Service] OTP sent to ${phone}`);
    return { success: true, data };
  } catch (error) {
    console.error("[SMS Service catch]:", error);
    return { success: false, error };
  }
}
