import type { Instrumentation } from "next";

/** Every server error (pages, API routes, server actions) goes to the ZeoFex Workspace as an incident. */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
    if (process.env.NEXT_RUNTIME !== "nodejs") return;
    const { reportIncident, errorReport } = await import("./server/monitoring/zeofex-monitor");
    const path = request.path.split("?")[0];
    // Payment routes are payment problems: Finance is told too.
    const payment = /\/(billing|webhooks\/paystack|subscription|checkout)/.test(path);
    await reportIncident(
        errorReport(err, {
            url: path,
            category: payment ? "PAYMENT" : "GENERAL",
            data: { method: request.method, route: context.routePath, type: context.routeType, digest: (err as { digest?: string }).digest },
        }),
    );
};
