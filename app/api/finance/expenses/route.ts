import { NextResponse } from "next/server";
import { requireUserAuth, requireUserAuthFromContext } from "@/server/auth/api-request-auth";
import { getExpensesList, createExpense } from "@/server/finance/finance-service";
import { getActiveBranchIdFromContext } from "@/server/auth/get-branch-id";
import { logShopActivity } from "@/server/platform/shop-activity-log";

export async function GET(req: Request) {
    try {
        const auth = await requireUserAuthFromContext();
        if (auth instanceof NextResponse) return auth;
        const { payload } = auth;
        const branchId = await getActiveBranchIdFromContext();
        const { searchParams } = new URL(req.url);

        const fromStr = searchParams.get("from");
        const toStr = searchParams.get("to");
        const category = searchParams.get("category") || undefined;
        const vendor = searchParams.get("vendor") || undefined;
        const search = searchParams.get("q") || searchParams.get("search") || undefined;

        const filters =
            fromStr || toStr || category || vendor || search
                ? {
                      from: fromStr ? new Date(fromStr) : undefined,
                      to: toStr ? new Date(toStr) : undefined,
                      category: category && category !== "all" ? category : undefined,
                      vendor,
                      search,
                  }
                : undefined;

        const list = await getExpensesList(payload.bid, branchId, filters);

        return NextResponse.json(list);
    } catch (error) {
        console.error("GET /api/finance/expenses failed:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

export async function POST(req: Request) {
    try {
        const auth = await requireUserAuth(req);
        if (auth instanceof NextResponse) return auth;
        const { payload } = auth;
        const branchId = await getActiveBranchIdFromContext();
        const body = await req.json().catch(() => null);

        // Check the input first, so a bad expense gets a clear 400 instead of a 500.
        const date = new Date(body?.date);
        const amountGhs = Number(String(body?.amountGhs ?? "").replace(/,/g, ""));
        const description = typeof body?.description === "string" ? body.description.trim() : "";
        const problems: string[] = [];
        if (!body || typeof body !== "object") problems.push("Send the expense details");
        if (Number.isNaN(date.getTime())) problems.push("Pick a valid date");
        if (!description) problems.push("Add a description");
        if (!Number.isFinite(amountGhs) || amountGhs < 0) problems.push("Enter a valid amount");
        if (problems.length) {
            return NextResponse.json({ error: `${problems.join(". ")}.` }, { status: 400 });
        }

        const expense = await createExpense(
            payload.bid,
            {
                date,
                description,
                category: body.category,
                amountGhs,
                status: body.status,
                paymentMethod: body.paymentMethod ?? null,
                vendor: body.vendor ?? null,
                receiptUrl: body.receiptUrl ?? null,
            },
            branchId,
        );

        void logShopActivity({
            req,
            userId: payload.sub,
            businessId: payload.bid,
            action: "shop.expense.recorded",
            resource: "expense",
            resourceId: expense.id,
            detail: `${description} · GHS ${amountGhs.toFixed(2)}`,
        });

        return NextResponse.json({ success: true, expenseId: expense.id });
    } catch (error) {
        console.error("POST /api/finance/expenses failed:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
