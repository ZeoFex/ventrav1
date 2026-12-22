import { asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/server/db";
import { tutorials, type TutorialSource } from "@/server/db/schema/tutorials";

/** Fixed categories so guides group the same way in admin and in the shop dashboard. */
export const TUTORIAL_CATEGORIES = [
    "Getting started",
    "Selling at the till",
    "Products & stock",
    "Customers & orders",
    "Staff & branches",
    "Finance & reports",
    "Online shop",
    "Settings & account",
] as const;

export type TutorialDto = {
    id: string;
    title: string;
    description: string | null;
    category: string;
    source: TutorialSource;
    videoUrl: string;
    /** Ready-to-use player URL for YouTube / Vimeo, null for uploads and other links. */
    embedUrl: string | null;
    thumbnailUrl: string | null;
    durationSeconds: number | null;
    sortOrder: number;
    isPublished: boolean;
    viewCount: number;
    createdAt: string;
    updatedAt: string;
};

/** Work out where a pasted link points and how to play it. */
export function classifyVideoUrl(raw: string): { source: TutorialSource; embedUrl: string | null; thumb: string | null } {
    let url: URL;
    try {
        url = new URL(raw.trim());
    } catch {
        return { source: "link", embedUrl: null, thumb: null };
    }
    const host = url.hostname.replace(/^www\.|^m\./, "");
    let yt: string | null = null;
    if (host === "youtu.be") yt = url.pathname.slice(1).split("/")[0] || null;
    else if (host === "youtube.com" || host === "youtube-nocookie.com") {
        if (url.pathname === "/watch") yt = url.searchParams.get("v");
        else {
            const m = url.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]{6,})/);
            yt = m?.[1] ?? null;
        }
    }
    if (yt && /^[\w-]{6,20}$/.test(yt)) {
        return {
            source: "youtube",
            embedUrl: `https://www.youtube-nocookie.com/embed/${yt}?rel=0&modestbranding=1`,
            thumb: `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`,
        };
    }
    if (host === "vimeo.com" || host === "player.vimeo.com") {
        const m = url.pathname.match(/(\d{5,})/);
        if (m) return { source: "vimeo", embedUrl: `https://player.vimeo.com/video/${m[1]}`, thumb: null };
    }
    return { source: "link", embedUrl: null, thumb: null };
}

function toDto(r: typeof tutorials.$inferSelect): TutorialDto {
    const source = r.source as TutorialSource;
    const embed = source === "youtube" || source === "vimeo" ? classifyVideoUrl(r.videoUrl) : null;
    return {
        id: r.id,
        title: r.title,
        description: r.description,
        category: r.category,
        source,
        videoUrl: r.videoUrl,
        embedUrl: embed?.embedUrl ?? null,
        thumbnailUrl: r.thumbnailUrl ?? embed?.thumb ?? null,
        durationSeconds: r.durationSeconds,
        sortOrder: r.sortOrder,
        isPublished: r.isPublished,
        viewCount: r.viewCount,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
    };
}

export async function listTutorials({ publishedOnly }: { publishedOnly: boolean }): Promise<TutorialDto[]> {
    const rows = await db
        .select()
        .from(tutorials)
        .where(publishedOnly ? eq(tutorials.isPublished, true) : undefined)
        .orderBy(asc(tutorials.sortOrder), desc(tutorials.createdAt));
    return rows.map(toDto);
}

export type TutorialInput = {
    title: string;
    description?: string | null;
    category: string;
    /** "upload" for files sent through the uploader; otherwise detected from the link. */
    source?: "upload";
    videoUrl: string;
    thumbnailUrl?: string | null;
    durationSeconds?: number | null;
    isPublished?: boolean;
};

export async function createTutorial(input: TutorialInput, createdBy: string | null): Promise<TutorialDto> {
    const source: TutorialSource = input.source === "upload" ? "upload" : classifyVideoUrl(input.videoUrl).source;
    const [{ next }] = await db
        .select({ next: sql<number>`coalesce(max(${tutorials.sortOrder}), -1)::int + 1` })
        .from(tutorials);
    const [row] = await db
        .insert(tutorials)
        .values({
            title: input.title.trim(),
            description: input.description?.trim() || null,
            category: input.category,
            source,
            videoUrl: input.videoUrl.trim(),
            thumbnailUrl: input.thumbnailUrl?.trim() || null,
            durationSeconds: input.durationSeconds ?? null,
            isPublished: input.isPublished ?? true,
            sortOrder: Number(next ?? 0),
            createdBy,
        })
        .returning();
    return toDto(row);
}

export async function updateTutorial(
    id: string,
    patch: Partial<TutorialInput> & { sortOrder?: number },
): Promise<TutorialDto | null> {
    const set: Partial<typeof tutorials.$inferInsert> = { updatedAt: new Date() };
    if (patch.title !== undefined) set.title = patch.title.trim();
    if (patch.description !== undefined) set.description = patch.description?.trim() || null;
    if (patch.category !== undefined) set.category = patch.category;
    if (patch.videoUrl !== undefined) {
        set.videoUrl = patch.videoUrl.trim();
        set.source = patch.source === "upload" ? "upload" : classifyVideoUrl(patch.videoUrl).source;
    }
    if (patch.thumbnailUrl !== undefined) set.thumbnailUrl = patch.thumbnailUrl?.trim() || null;
    if (patch.durationSeconds !== undefined) set.durationSeconds = patch.durationSeconds;
    if (patch.isPublished !== undefined) set.isPublished = patch.isPublished;
    if (patch.sortOrder !== undefined) set.sortOrder = patch.sortOrder;
    const [row] = await db.update(tutorials).set(set).where(eq(tutorials.id, id)).returning();
    return row ? toDto(row) : null;
}

/** Swap a guide with its neighbour in the display order. */
export async function moveTutorial(id: string, direction: "up" | "down"): Promise<void> {
    const all = await db
        .select({ id: tutorials.id })
        .from(tutorials)
        .orderBy(asc(tutorials.sortOrder), desc(tutorials.createdAt));
    const i = all.findIndex((r) => r.id === id);
    const j = direction === "up" ? i - 1 : i + 1;
    if (i < 0 || j < 0 || j >= all.length) return;
    [all[i], all[j]] = [all[j], all[i]];
    await db.transaction(async (tx) => {
        for (let k = 0; k < all.length; k++) {
            await tx.update(tutorials).set({ sortOrder: k }).where(eq(tutorials.id, all[k].id));
        }
    });
}

export async function deleteTutorial(id: string): Promise<boolean> {
    const rows = await db.delete(tutorials).where(eq(tutorials.id, id)).returning({ id: tutorials.id });
    return rows.length > 0;
}

export async function recordTutorialView(id: string): Promise<void> {
    await db
        .update(tutorials)
        .set({ viewCount: sql`${tutorials.viewCount} + 1` })
        .where(eq(tutorials.id, id));
}
