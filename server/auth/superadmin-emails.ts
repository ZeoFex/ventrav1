import { SUPPORT_EMAIL } from "@/app/lib/contact-emails";
/**
 * Outbound emails for platform admins (verification + notification copies).
 */
import { Resend } from "resend";
import { env } from "../config/env";
import { getResendFromEmail } from "./email-config";

const resend = new Resend(env.RESEND_API_KEY);

const esc = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function shell(inner: string) {
    return `
<div style="background:#f5f5f5;padding:32px 16px;font-family:-apple-system,Segoe UI,Roboto,sans-serif;">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e5e5e5;border-radius:12px;overflow:hidden;">
    <div style="background:#003527;padding:16px 24px;color:#ffffff;font-weight:700;font-size:15px;letter-spacing:.2px;">
      VentraPOS <span style="color:#8ff5c9;font-weight:600;font-size:12px;letter-spacing:1.5px;text-transform:uppercase;margin-left:6px;">Platform Admin</span>
    </div>
    <div style="padding:28px 24px;color:#1f2937;font-size:15px;line-height:1.55;">${inner}</div>
  </div>
  <p style="max-width:560px;margin:14px auto 0;color:#9ca3af;font-size:12px;text-align:center;">
    You get this because you're a VentraPOS platform admin.
  </p>
</div>`;
}

export async function sendAdminVerificationEmail({
    to,
    firstName,
    code,
}: {
    to: string;
    firstName: string;
    code: string;
}) {
    try {
        const { error } = await resend.emails.send({
            from: getResendFromEmail("VentraPOS Admin"),
            replyTo: SUPPORT_EMAIL,
            to: [to],
            subject: `${code} is your VentraPOS admin verification code`,
            html: shell(`
      <h1 style="margin:0 0 12px;font-size:20px;color:#003527;">Verify your admin email</h1>
      <p style="margin:0 0 8px;">Hi ${esc(firstName)},</p>
      <p style="margin:0;">Enter this code in <b>My account</b> to confirm this address. Platform notifications will then be copied here.</p>
      <div style="margin:24px 0;padding:20px;background:#f3f4f6;border-radius:10px;text-align:center;font-size:30px;font-weight:700;letter-spacing:8px;color:#003527;">${code}</div>
      <p style="margin:0;color:#6b7280;font-size:13px;">The code expires in 10 minutes. If you didn't ask for it, you can ignore this email.</p>`),
        });
        if (error) {
            console.error("[admin-email] verification", error);
            return { success: false as const };
        }
        return { success: true as const };
    } catch (err) {
        console.error("[admin-email] verification", err);
        return { success: false as const };
    }
}

export async function sendAdminNotificationEmail({
    to,
    title,
    body,
    link,
    when,
}: {
    to: string[];
    title: string;
    body: string;
    link: string;
    when: Date;
}) {
    if (to.length === 0) return;
    const html = shell(`
      <p style="margin:0 0 6px;color:#6b7280;font-size:12px;text-transform:uppercase;letter-spacing:1.2px;">New platform notification</p>
      <h1 style="margin:0 0 10px;font-size:19px;color:#003527;">${esc(title)}</h1>
      <p style="margin:0 0 22px;">${esc(body)}</p>
      <a href="${esc(link)}" style="display:inline-block;background:#003527;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:11px 20px;border-radius:999px;">Open in admin</a>
      <p style="margin:22px 0 0;color:#9ca3af;font-size:12px;">${esc(when.toUTCString())} · Turn these emails off in My account.</p>`);
    // One email per admin, so addresses are never shown to each other.
    await Promise.all(
        to.map(async (addr) => {
            try {
                const { error } = await resend.emails.send({
                    from: getResendFromEmail("VentraPOS Admin"),
            replyTo: SUPPORT_EMAIL,
                    to: [addr],
                    subject: `[VentraPOS] ${title}`,
                    html,
                });
                if (error) console.error("[admin-email] notification", error);
            } catch (err) {
                console.error("[admin-email] notification", err);
            }
        }),
    );
}
