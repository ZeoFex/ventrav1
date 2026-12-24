import { NextResponse } from "next/server";
import { normalizeExpiryDate } from "@/app/lib/expiry-date";
import { requireUserAuth, requireUserAuthFromContext } from "@/server/auth/api-request-auth";
import { getActiveBranchIdFromContext } from "@/server/auth/get-branch-id";
import { getProducts, saveProduct } from "@/server/products/product-service";
import { triggerMasterCatalogSync } from "@/server/catalog/master-catalog-service";
import {
    findDuplicateBarcodeInBusiness,
    normalizeProductBarcode,
} from "@/server/products/barcode-duplicate-check";
import { upsertGlobalBarcodeEntry } from "@/server/products/global-barcode-catalog-service";
import { resolveBusinessName } from "@/server/platform/platform-notification-service";
import { logShopActivity } from "@/server/platform/shop-activity-log";

/**
 * GET /api/products
 * Returns a list of products for the authenticated business.
 * Leverages Redis caching for "Instant Load" performance.
 */
export async function GET() {
    try {
        const auth = await requireUserAuthFromContext();
        if (auth instanceof NextResponse) return auth;
        const { payload } = auth;
        const branchId = await getActiveBranchIdFromContext();
        const products = await getProducts(payload.bid, branchId);

        // No browser caching — Redis handles server-side speed.
        // This prevents stale stock data from overwriting optimistic updates.
        return NextResponse.json(products, {
            headers: {
                "Cache-Control": "no-store",
            },
        });
    } catch (error) {
        console.error("GET /api/products failed:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

/**
 * POST /api/products
 * Creates a new product and invalidates the cache.
 */
export async function POST(req: Request) {
    try {
        const auth = await requireUserAuth(req);
        if (auth instanceof NextResponse) return auth;
        const { payload } = auth;
        const branchId = await getActiveBranchIdFromContext();
        if (branchId === "all") {
            return NextResponse.json({ error: "Cannot create product in Global View." }, { status: 400 });
        }

        const body = await req.json();

        const result = await saveProduct({
            ...body,
            businessId: payload.bid,
            branchId: branchId,
        });

        triggerMasterCatalogSync(result.id, payload.bid);

        void logShopActivity({
            req,
            userId: payload.sub,
            businessId: payload.bid,
            action: "shop.product.added",
            resource: "product",
            resourceId: result.id,
            detail: [body.name, body.sku].filter(Boolean).join(" · ") || "Product added",
        });

        return NextResponse.json(result, { status: 201 });
    } catch (error) {
        console.error("POST /api/products failed:", error);
        const message = error instanceof Error ? error.message : "Failed to save product";
        return NextResponse.json({ error: message }, { status: 400 });
    }
}

/**
 * DELETE /api/products?id=...
 */
export async function DELETE(req: Request) {
    try {
        const { searchParams } = new URL(req.url);
        const id = searchParams.get("id");

        if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

        const auth = await requireUserAuth(req);
        if (auth instanceof NextResponse) return auth;
        const { payload } = auth;
        const branchId = await getActiveBranchIdFromContext();

        // Delete from DB and Invalidate cache
        const { redis } = await import("@/server/lib/redis");
        const { db } = await import("@/server/db");
        const { products } = await import("@/server/db/schema/products");
        const { eq, and } = await import("drizzle-orm");

        await db.delete(products).where(and(
            eq(products.id, id),
            eq(products.businessId, payload.bid),
            branchId && branchId !== "all" ? eq(products.branchId, branchId) : undefined
        ));

        void logShopActivity({
            req,
            userId: payload.sub,
            businessId: payload.bid,
            action: "shop.product.deleted",
            resource: "product",
            resourceId: id,
            detail: "Product deleted",
        });

        await Promise.all([
            redis.del(`products:biz_${payload.bid}:brn_${branchId || 'all'}:list`),
            redis.del(`products:biz_${payload.bid}:brn_all:list`)
        ]);

        return NextResponse.json({ success: true });
    } catch (err) {
        console.error(err);
        return NextResponse.json({ error: "Delete failed" }, { status: 500 });
    }
}

/**
 * PUT /api/products
 * Updates an existing product.
 */
export async function PUT(req: Request) {
    try {
        const auth = await requireUserAuth(req);
        if (auth instanceof NextResponse) return auth;
        const { payload } = auth;
        const branchId = await getActiveBranchIdFromContext();
        const { id, ...data } = await req.json();

        if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

        const normalizedBarcode = normalizeProductBarcode(data.barcode);
        if (normalizedBarcode) {
            const dup = await findDuplicateBarcodeInBusiness(
                payload.bid,
                normalizedBarcode,
                id,
            );
            if (dup) {
                return NextResponse.json(
                    {
                        error: `Barcode already used by "${dup.productName}". Use a different barcode or edit that product.`,
                    },
                    { status: 400 },
                );
            }
        }

        const { redis } = await import("@/server/lib/redis");
        const { db } = await import("@/server/db");
        const { products, productTags } = await import("@/server/db/schema/products");
        const { eq, and } = await import("drizzle-orm");

        await db.transaction(async (tx) => {
            // Update product
            await tx
                .update(products)
                .set({
                    categoryId: data.categoryId || null,
                    subcategoryId: data.subcategoryId || null,
                    name: data.name,
                    slug: data.slug,
                    sku: data.sku,
                    barcode: normalizedBarcode,
                    description: data.description,
                    imageSrc: data.imageSrc,
                    priceGhs: data.priceGhs,
                    costPriceGhs: data.costPriceGhs,
                    stock: data.stock,
                    reorderAt: data.reorderAt,
                    unit: data.unit || "piece",
                    ...("expiryDate" in data ? { expiryDate: normalizeExpiryDate(data.expiryDate) } : {}),
                    status: data.status,
                    updatedAt: new Date(),
                })
                .where(and(
                    eq(products.id, id),
                    eq(products.businessId, payload.bid),
                    branchId && branchId !== "all" ? eq(products.branchId, branchId) : undefined
                ));

            // Update tags if provided
            if (data.tagIds) {
                await tx.delete(productTags).where(eq(productTags.productId, id));
                if (data.tagIds.length > 0) {
                    await tx.insert(productTags).values(
                        data.tagIds.map((tid: string) => ({
                            productId: id,
                            tagId: tid,
                        }))
                    );
                }
            }

            // Sync variations if provided
            if (data.variations) {
                const { productVariations } = await import("@/server/db/schema/products");
                const { prepareVariations } = await import("@/server/products/product-service");
                
                await tx.delete(productVariations).where(eq(productVariations.productId, id));
                if (data.variations.length > 0) {
                    await tx.insert(productVariations).values(prepareVariations(id, data.variations));
                }
            }
        });

        triggerMasterCatalogSync(id, payload.bid);

        void logShopActivity({
            req,
            userId: payload.sub,
            businessId: payload.bid,
            action: "shop.product.updated",
            resource: "product",
            resourceId: id,
            detail: typeof data.name === "string" ? data.name : "Product updated",
        });

        if (normalizedBarcode) {
            void resolveBusinessName(payload.bid).then((shopName) =>
                upsertGlobalBarcodeEntry({
                    barcode: normalizedBarcode,
                    productName: data.name,
                    description: data.description,
                    imageSrc: data.imageSrc,
                    unit: data.unit,
                    sourceBusinessId: payload.bid,
                    sourceBusinessName: shopName,
                }).catch((err) => console.error("[global-barcode-catalog] upsert failed:", err)),
            );
        }

        // Invalidate cache
        await Promise.all([
            redis.del(`products:biz_${payload.bid}:brn_${branchId || 'all'}:list`),
            redis.del(`products:biz_${payload.bid}:brn_all:list`)
        ]);

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("PUT /api/products failed:", error);
        const message = error instanceof Error ? error.message : "Update failed";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
