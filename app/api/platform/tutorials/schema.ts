import { z } from "zod";
import { TUTORIAL_CATEGORIES } from "@/server/tutorials/tutorial-service";

const httpsUrl = z
    .string()
    .trim()
    .url("Enter a full link starting with https://")
    .refine((u) => u.startsWith("https://"), "Use an https:// link");

export const tutorialBody = z
    .object({
        title: z.string().trim().min(3, "Give the guide a title").max(160),
        description: z.string().trim().max(2000).nullable().optional(),
        category: z.enum(TUTORIAL_CATEGORIES),
        source: z.literal("upload").optional(),
        videoUrl: httpsUrl,
        thumbnailUrl: httpsUrl.nullable().optional(),
        durationSeconds: z.number().int().min(1).max(6 * 60 * 60).nullable().optional(),
        isPublished: z.boolean().optional(),
    })
    .strict();

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
