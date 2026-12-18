/**
 * Sends problems to the ZeoFex Workspace (Incidents), where they are grouped and the right people are told.
 * Needs ZEOFEX_MONITOR_URL (the Workspace address), ZEOFEX_MONITOR_SOURCE and ZEOFEX_MONITOR_SECRET
 * (from Workspace → Incidents → Products and keys). Without them nothing is sent. Never throws.
 *
 * Reads process.env directly (not server/config/env) so it also works inside instrumentation.ts.
 */
import crypto from "node:crypto";

export type IncidentReport = {
    kind: "SERVER" | "BROWSER" | "REPORT";
    title: string;
    message?: string;
    stack?: string;
    url?: string;
    category?: "PAYMENT" | "GENERAL";
    severity?: "CRITICAL" | "HIGH" | "NORMAL" | "LOW";
    customerRef?: string;
    customerName?: string;
    userNote?: string;
    data?: Record<string, unknown>;
    fingerprint?: string;
    screenshot?: { mime: string; base64: string };
};

export function monitorConfigured() {
    return !!(process.env.ZEOFEX_MONITOR_URL && process.env.ZEOFEX_MONITOR_SOURCE && process.env.ZEOFEX_MONITOR_SECRET);
}

const release = () => process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || process.env.npm_package_version || undefined;

export async function reportIncident(r: IncidentReport): Promise<void> {
    if (!monitorConfigured()) return;
    try {
        const raw = JSON.stringify({ release: release(), ...r });
        const ts = String(Math.floor(Date.now() / 1000));
        const sig = crypto.createHmac("sha256", process.env.ZEOFEX_MONITOR_SECRET!).update(`${ts}.${raw}`).digest("hex");
        const res = await fetch(`${process.env.ZEOFEX_MONITOR_URL!.replace(/\/$/, "")}/api/incidents/events`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-zeofex-source": process.env.ZEOFEX_MONITOR_SOURCE!,
                "x-zeofex-timestamp": ts,
                "x-zeofex-signature": sig,
            },
            body: raw,
            signal: AbortSignal.timeout(5000),
        });
        if (!res.ok) console.warn("[zeofex-monitor] Workspace refused report:", res.status);
    } catch (e) {
        console.warn("[zeofex-monitor] could not report:", e);
    }
}

/** A report from a caught error. */
export function errorReport(err: unknown, extra: Omit<IncidentReport, "kind" | "title"> & { kind?: IncidentReport["kind"] } = {}): IncidentReport {
    const e = err instanceof Error ? err : new Error(String(err));
    return { kind: "SERVER", title: `${e.name}: ${e.message}`.slice(0, 200), message: e.message, stack: e.stack, ...extra };
}
