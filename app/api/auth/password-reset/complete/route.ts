/**
 * POST /api/auth/password-reset/complete
 *
 * Saves the new password after the SMS code was confirmed.
 */
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AuthError } from "@/server/auth/auth-service";
import { completePhoneReset } from "@/server/auth/phone-password-reset";
import { createPasswordSchema } from "@/lib/password-requirements";

const schema = z
    .object({
        resetToken: z.string().trim().min(1),
        newPassword: createPasswordSchema(),
        confirmPassword: z.string(),
    })
    .refine((v) => v.newPassword === v.confirmPassword, {
        message: "Passwords do not match",
        path: ["confirmPassword"],
    });

export async function POST(req: NextRequest) {
    try {
        const parsed = schema.safeParse(await req.json().catch(() => null));
        if (!parsed.success) {
            return NextResponse.json(
                { error: parsed.error.issues[0]?.message ?? "Check the new password and try again" },
                { status: 400 },
            );
        }

        await completePhoneReset(parsed.data.resetToken, parsed.data.newPassword);
        return NextResponse.json({ message: "Password changed. You can sign in now." });
    } catch (error) {
        if (error instanceof AuthError) {
            return NextResponse.json({ error: error.message, code: error.code }, { status: 400 });
        }
        console.error("[POST /api/auth/password-reset/complete] Error:", error);
        return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
    }
}
