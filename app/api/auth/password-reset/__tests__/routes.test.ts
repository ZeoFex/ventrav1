import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { POST as sendCode } from "../send-code/route";
import { POST as verifyCode } from "../verify-code/route";
import { POST as complete } from "../complete/route";
import {
    requestPhoneResetCode,
    verifyPhoneResetCode,
    completePhoneReset,
} from "@/server/auth/phone-password-reset";
import { AuthError } from "@/server/auth/auth-service";
import { rateLimitKey } from "@/server/lib/rate-limit";

vi.mock("@/server/auth/auth-service", () => ({
    AuthError: class AuthError extends Error {
        code: string;
        constructor(code: string, message: string) {
            super(message);
            this.code = code;
        }
    },
}));

vi.mock("@/server/auth/phone-password-reset", async () => {
    const utils = await import("@/server/auth/phone-utils");
    return {
        requestPhoneResetCode: vi.fn(),
        verifyPhoneResetCode: vi.fn(),
        completePhoneReset: vi.fn(),
        resetPhoneKey: (phone: string) => {
            const key = utils.phoneNormalizedKey(phone);
            return key.length >= 12 && key.startsWith("233") ? key : null;
        },
    };
});

vi.mock("@/server/lib/rate-limit", () => ({ rateLimitKey: vi.fn() }));
vi.mock("@/server/config/env", () => ({ env: { RATE_LIMIT_AUTH_EMAIL_WINDOW_SEC: 900 } }));

const req = (path: string, body: unknown) =>
    new NextRequest(`http://localhost:3000/api/auth/password-reset/${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });

beforeEach(() => {
    vi.mocked(rateLimitKey).mockResolvedValue({ ok: true });
});

describe("POST /api/auth/password-reset/send-code", () => {
    it("rejects an unknown account type or a non-Ghana number", async () => {
        expect((await sendCode(req("send-code", { accountType: "admin", phone: "0244123456" }))).status).toBe(400);
        expect((await sendCode(req("send-code", { accountType: "customer", phone: "12345" }))).status).toBe(400);
        expect(requestPhoneResetCode).not.toHaveBeenCalled();
    });

    it("sends the code and gives the same answer whether or not the account exists", async () => {
        vi.mocked(requestPhoneResetCode).mockResolvedValue({});
        for (const accountType of ["owner", "staff", "customer"] as const) {
            const res = await sendCode(req("send-code", { accountType, phone: "024 412 3456" }));
            expect(res.status).toBe(200);
            const data = await res.json();
            expect(data.message).toMatch(/If an account uses this number/);
            expect(data._devCode).toBeUndefined();
            expect(requestPhoneResetCode).toHaveBeenCalledWith(accountType, "024 412 3456");
        }
    });

    it("rate-limits by phone number", async () => {
        vi.mocked(rateLimitKey).mockImplementation(async (key: string) =>
            key.includes(":phone:") ? { ok: false } : { ok: true },
        );
        const res = await sendCode(req("send-code", { accountType: "staff", phone: "0244123456" }));
        expect(res.status).toBe(429);
        expect(requestPhoneResetCode).not.toHaveBeenCalled();
    });
});

describe("POST /api/auth/password-reset/verify-code", () => {
    it("needs a 6-digit code", async () => {
        const res = await verifyCode(req("verify-code", { accountType: "customer", phone: "0244123456", code: "12a456" }));
        expect(res.status).toBe(400);
    });

    it("returns the reset token for the right code", async () => {
        vi.mocked(verifyPhoneResetCode).mockResolvedValue({ resetToken: "tok" });
        const res = await verifyCode(req("verify-code", { accountType: "customer", phone: "0244123456", code: "123456" }));
        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({ resetToken: "tok" });
    });

    it("maps a wrong code to 400 and too many tries to 429", async () => {
        vi.mocked(verifyPhoneResetCode).mockRejectedValueOnce(new AuthError("INVALID_OTP", "wrong"));
        expect((await verifyCode(req("verify-code", { accountType: "staff", phone: "0244123456", code: "000000" }))).status).toBe(400);
        vi.mocked(verifyPhoneResetCode).mockRejectedValueOnce(new AuthError("OTP_EXHAUSTED", "too many"));
        expect((await verifyCode(req("verify-code", { accountType: "staff", phone: "0244123456", code: "000000" }))).status).toBe(429);
    });
});

describe("POST /api/auth/password-reset/complete", () => {
    it("refuses a weak or mismatched password", async () => {
        expect((await complete(req("complete", { resetToken: "t", newPassword: "short", confirmPassword: "short" }))).status).toBe(400);
        expect((await complete(req("complete", { resetToken: "t", newPassword: "Password123!", confirmPassword: "Password123?" }))).status).toBe(400);
        expect(completePhoneReset).not.toHaveBeenCalled();
    });

    it("saves the new password", async () => {
        vi.mocked(completePhoneReset).mockResolvedValue();
        const res = await complete(req("complete", { resetToken: "t", newPassword: "Password123!", confirmPassword: "Password123!" }));
        expect(res.status).toBe(200);
        expect(completePhoneReset).toHaveBeenCalledWith("t", "Password123!");
    });

    it("reports an expired token", async () => {
        vi.mocked(completePhoneReset).mockRejectedValue(new AuthError("INVALID_CREDENTIALS", "expired"));
        const res = await complete(req("complete", { resetToken: "t", newPassword: "Password123!", confirmPassword: "Password123!" }));
        expect(res.status).toBe(400);
    });
});
