import { groq } from "@ai-sdk/groq";
import {
    convertToModelMessages,
    safeValidateUIMessages,
    streamText,
    type UIMessage,
} from "ai";
import { NextResponse } from "next/server";
import { assertGroqApiKeyConfigured } from "@/app/lib/copilot/config";
import { getZuriGroqModelId } from "@/app/lib/zuri/config";
import { isZuriRateLimited } from "@/app/lib/zuri/rate-limit";
import { resolveActiveSuperadminFromRequest } from "@/server/auth/api-request-auth";
import {
    buildPlatformZuriContext,
    buildPlatformZuriSystemPrompt,
} from "@/server/platform/platform-zuri-context";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Keep the conversation sent to the model bounded. */
const MAX_HISTORY = 20;

/** POST — admin Zuri: answers questions about the whole platform from a live snapshot. */
export async function POST(req: Request): Promise<Response> {
    try {
        const admin = await resolveActiveSuperadminFromRequest(req);
        if (!admin) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        if (await isZuriRateLimited(`superadmin:${admin.id}`)) {
            return NextResponse.json(
                { error: "Zuri daily message limit reached. Try again tomorrow." },
                { status: 429 },
            );
        }

        let body: unknown;
        try {
            body = await req.json();
        } catch {
            return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
        }
        const rec = body && typeof body === "object" ? (body as Record<string, unknown>) : null;

        const validated = await safeValidateUIMessages({ messages: rec?.messages ?? [] });
        if (!validated.success) {
            return NextResponse.json(
                { error: validated.error.message || "Invalid messages" },
                { status: 400 },
            );
        }
        const uiMessages = (validated.data as UIMessage[]).slice(-MAX_HISTORY);
        if (uiMessages.length === 0) {
            return NextResponse.json({ error: "messages required" }, { status: 400 });
        }

        assertGroqApiKeyConfigured();

        const snapshot = await buildPlatformZuriContext();
        const system = buildPlatformZuriSystemPrompt(
            snapshot,
            [admin.firstName, admin.lastName].filter(Boolean).join(" ") || "Admin",
        );

        const result = streamText({
            model: groq(getZuriGroqModelId()),
            system,
            messages: await convertToModelMessages(uiMessages),
            temperature: 0.15,
            maxOutputTokens: 2048,
        });

        return result.toUIMessageStreamResponse();
    } catch (e) {
        console.error("POST /api/platform/zuri/chat", e);
        const message =
            e instanceof Error && e.message.includes("GROQ_API_KEY")
                ? "Zuri is unavailable: AI key not configured."
                : "Zuri hit an error. Try again.";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
