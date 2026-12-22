"use client";

import { useEffect } from "react";
import { ExternalLink, PlayCircle, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type GuideVideo = {
    id: string;
    title: string;
    description: string | null;
    category: string;
    source: "upload" | "youtube" | "vimeo" | "link";
    videoUrl: string;
    embedUrl: string | null;
    thumbnailUrl: string | null;
    durationSeconds: number | null;
};

export function formatDuration(sec: number | null | undefined) {
    if (!sec || sec <= 0) return null;
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
}

/** 16:9 thumbnail with a play badge; falls back to a branded tile when there's no image. */
export function GuideThumb({ guide, className }: { guide: GuideVideo; className?: string }) {
    const dur = formatDuration(guide.durationSeconds);
    return (
        <span className={cn("relative block aspect-video overflow-hidden rounded-lg bg-[#003527]", className)}>
            {guide.thumbnailUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={guide.thumbnailUrl} alt="" className="size-full object-cover" loading="lazy" />
            ) : (
                <span className="flex size-full items-center justify-center bg-[linear-gradient(135deg,#003527,#0b5c3e)]">
                    <span className="px-3 text-center text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8ff5c9]/80">
                        {guide.category}
                    </span>
                </span>
            )}
            <span className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/20">
                <PlayCircle className="size-10 text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)]" aria-hidden />
            </span>
            {dur ? (
                <span className="absolute bottom-1.5 right-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[10.5px] font-semibold tabular-nums text-white">
                    {dur}
                </span>
            ) : null}
        </span>
    );
}

/** Full-screen-ish player dialog for one guide. */
export function GuidePlayerDialog({
    guide,
    onClose,
}: {
    guide: GuideVideo | null;
    onClose: () => void;
}) {
    useEffect(() => {
        if (!guide) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        document.addEventListener("keydown", onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = prev;
        };
    }, [guide, onClose]);

    if (!guide) return null;

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-3 sm:p-6" role="dialog" aria-modal="true" aria-label={guide.title}>
            <button type="button" className="absolute inset-0" aria-label="Close video" onClick={onClose} />
            <div className="relative w-full max-w-5xl overflow-hidden rounded-2xl bg-[#0b0d0c] shadow-2xl">
                <div className="flex items-start gap-3 px-4 py-3 sm:px-5">
                    <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8ff5c9]/80">{guide.category}</p>
                        <h2 className="truncate text-[15px] font-semibold text-white sm:text-base">{guide.title}</h2>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex size-9 shrink-0 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
                        aria-label="Close"
                    >
                        <X className="size-5" />
                    </button>
                </div>
                <div className="aspect-video w-full bg-black">
                    {guide.embedUrl ? (
                        <iframe
                            src={`${guide.embedUrl}${guide.embedUrl.includes("?") ? "&" : "?"}autoplay=1`}
                            title={guide.title}
                            className="size-full"
                            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                            allowFullScreen
                        />
                    ) : guide.source === "upload" ? (
                        <video
                            src={guide.videoUrl}
                            poster={guide.thumbnailUrl ?? undefined}
                            controls
                            autoPlay
                            playsInline
                            className="size-full"
                        />
                    ) : (
                        <div className="flex size-full flex-col items-center justify-center gap-3 text-white/80">
                            <p className="text-sm">This guide is hosted on another site.</p>
                            <a
                                href={guide.videoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#003527]"
                            >
                                Open video <ExternalLink className="size-4" />
                            </a>
                        </div>
                    )}
                </div>
                {guide.description ? (
                    <p className="max-h-32 overflow-y-auto whitespace-pre-wrap px-4 py-3 text-[13.5px] leading-relaxed text-white/75 sm:px-5">
                        {guide.description}
                    </p>
                ) : null}
            </div>
        </div>
    );
}
