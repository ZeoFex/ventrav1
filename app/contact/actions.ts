"use server";

import { z } from "zod";
import { headers } from "next/headers";
import { sendContactEmail, sendMessageReceivedEmail } from "@/server/auth/email-service";
import { rateLimitKey } from "@/server/lib/rate-limit";

const contactSchema = z.object({
  fullName: z.string().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().email("Invalid email address"),
  subject: z.string().min(3, "Subject must be at least 3 characters").max(150),
  message: z.string().min(10, "Message must be at least 10 characters").max(2000),
});

export async function submitContactForm(formData: z.infer<typeof contactSchema>) {
  try {
    // 1. Validate on server
    const parsed = contactSchema.safeParse(formData);
    
    if (!parsed.success) {
      return { 
        success: false, 
        error: "Validation failed", 
        details: parsed.error.flatten().fieldErrors 
      };
    }

    const { fullName, email, subject, message } = parsed.data;

    // Stop the form being used to flood the team (or someone else's inbox) with emails.
    const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const perIp = await rateLimitKey(`contact:ip:${ip}`, 5, 600);
    if (!perIp.ok) {
      return { success: false, error: "Too many messages. Please try again in a few minutes." };
    }

    // 2. Send email
    const result = await sendContactEmail({
      senderName: fullName,
      senderEmail: email,
      subject,
      message,
    });

    if (!result.success) {
      return { success: false, error: "Failed to send message. Please try again later." };
    }

    // "We got your message" to the sender. At most 3 per address an hour, so it can't be used to spam someone.
    const perAddress = await rateLimitKey(`contact:ack:${email.trim().toLowerCase()}`, 3, 3600);
    if (perAddress.ok) {
      await sendMessageReceivedEmail({ to: email, firstName: fullName, topic: subject, message, source: "contact" });
    }

    return { 
      success: true, 
      message: "Your message has been sent. We've emailed you a confirmation, and someone from our team will get back to you as soon as possible." 
    };
  } catch (error) {
    console.error("[Contact Action Error]:", error);
    return { success: false, error: "An unexpected error occurred." };
  }
}
