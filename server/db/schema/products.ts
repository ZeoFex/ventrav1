import {
    pgTable,
    uuid,
    varchar,
    text,
    decimal,
    integer,
    boolean,
    timestamp,
    date,
    index,
    primaryKey,
    pgEnum,
} from "drizzle-orm/pg-core";
import { businesses } from "./businesses";
import { branches } from "./branches";

export const productStatusEnum = pgEnum("product_status", [
    "active",
    "archived",
    "out_of_stock",
]);

/** Categories for grouping products (e.g., Beverages, Snacks) */
export const categories = pgTable(
    "categories",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        businessId: uuid("business_id")
            .notNull()
            .references(() => businesses.id, { onDelete: "cascade" }),
        branchId: uuid("branch_id").references(() => branches.id, {
            onDelete: "set null",
        }),
        name: varchar("name", { length: 255 }).notNull(),
        slug: varchar("slug", { length: 255 }).notNull(),
        description: text("description"),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (t) => [
        index("categories_business_id_idx").on(t.businessId),
        index("categories_branch_id_idx").on(t.branchId),
    ],
);

/** Subcategories nested under a category (e.g., Smartphones under Electronics). */
export const subcategories = pgTable(
    "subcategories",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        businessId: uuid("business_id")
            .notNull()
            .references(() => businesses.id, { onDelete: "cascade" }),
        categoryId: uuid("category_id")
            .notNull()
            .references(() => categories.id, { onDelete: "cascade" }),
        branchId: uuid("branch_id").references(() => branches.id, {
            onDelete: "set null",
        }),
        name: varchar("name", { length: 255 }).notNull(),
        slug: varchar("slug", { length: 255 }).notNull(),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (t) => [
        index("subcategories_business_id_idx").on(t.businessId),
        index("subcategories_category_id_idx").on(t.categoryId),
        index("subcategories_branch_id_idx").on(t.branchId),
    ],
);

/** Tags for granular filtering (e.g., "Trending", "Special Offer") */
export const tags = pgTable(
    "tags",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        businessId: uuid("business_id")
            .notNull()
            .references(() => businesses.id, { onDelete: "cascade" }),
        branchId: uuid("branch_id").references(() => branches.id, {
            onDelete: "set null",
        }),
        name: varchar("name", { length: 100 }).notNull(),
        color: varchar("color", { length: 20 }), // e.g. emerald, rose, sky
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (t) => [
        index("tags_business_id_idx").on(t.businessId),
        index("tags_branch_id_idx").on(t.branchId)
    ]
);

/** The core Product catalog */
export const products = pgTable(
    "products",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        businessId: uuid("business_id")
            .notNull()
            .references(() => businesses.id, { onDelete: "cascade" }),
        categoryId: uuid("category_id").references(() => categories.id, {
            onDelete: "set null",
        }),
        subcategoryId: uuid("subcategory_id").references(() => subcategories.id, {
            onDelete: "set null",
        }),
        branchId: uuid("branch_id").references(() => branches.id, {
            onDelete: "set null",
        }),
        name: varchar("name", { length: 255 }).notNull(),
        slug: varchar("slug", { length: 255 }).notNull(),
        sku: varchar("sku", { length: 100 }).notNull(),
        barcode: varchar("barcode", { length: 100 }),
        description: text("description"),
        imageSrc: text("image_src"),
        priceGhs: decimal("price_ghs", { precision: 12, scale: 2 }).notNull(),
        costPriceGhs: decimal("cost_price_ghs", { precision: 12, scale: 2 }),

        // Inventory
        stock: integer("stock").default(0).notNull(),
        /** Units committed to open customer orders (layaway); sellable = stock - stockReserved. */
        stockReserved: integer("stock_reserved").default(0).notNull(),
        reorderAt: integer("reorder_at").default(5),
        trackInventory: boolean("track_inventory").default(true).notNull(),
        /**
         * Unit of measure (e.g. "piece", "kg", "g", "lb", "oz", "l", "ml",
         * "pack", "box"). Lets cold-stores, bakeries, pharmacies and any
         * other business sell by weight/volume as well as by count.
         */
        unit: varchar("unit", { length: 20 }).default("piece").notNull(),
        /** Optional best-before / expiry day set on the product itself (Add product). */
        expiryDate: date("expiry_date"),

        status: productStatusEnum("status").default("active").notNull(),

        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (t) => [
        index("products_business_id_idx").on(t.businessId),
        index("products_sku_idx").on(t.sku),
        index("products_barcode_idx").on(t.barcode),
        index("products_category_id_idx").on(t.categoryId),
        index("products_subcategory_id_idx").on(t.subcategoryId),
        index("products_branch_id_idx").on(t.branchId),
    ]
);

/** Linking Table: Products <-> Tags */
export const productTags = pgTable(
    "product_tags",
    {
        productId: uuid("product_id")
            .notNull()
            .references(() => products.id, { onDelete: "cascade" }),
        tagId: uuid("tag_id")
            .notNull()
            .references(() => tags.id, { onDelete: "cascade" }),
    },
    (t) => [primaryKey({ columns: [t.productId, t.tagId] })]
);
/** Saved barcode label generations — history for reprint/download. */
export const productBarcodeLabels = pgTable(
    "product_barcode_labels",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        businessId: uuid("business_id")
            .notNull()
            .references(() => businesses.id, { onDelete: "cascade" }),
        branchId: uuid("branch_id").references(() => branches.id, {
            onDelete: "set null",
        }),
        productId: uuid("product_id").references(() => products.id, {
            onDelete: "set null",
        }),
        labelName: varchar("label_name", { length: 255 }).notNull(),
        labelDescription: text("label_description").notNull(),
        imageSrc: text("image_src").notNull(),
        sku: varchar("sku", { length: 100 }).notNull(),
        priceGhs: decimal("price_ghs", { precision: 12, scale: 2 }),
        unit: varchar("unit", { length: 20 }),
        quantity: integer("quantity").default(1).notNull(),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (t) => [
        index("product_barcode_labels_business_id_idx").on(t.businessId),
        index("product_barcode_labels_branch_id_idx").on(t.branchId),
        index("product_barcode_labels_product_id_idx").on(t.productId),
        index("product_barcode_labels_created_at_idx").on(t.createdAt),
        index("product_barcode_labels_sku_idx").on(t.businessId, t.sku),
    ],
);

/**
 * Platform-wide retail barcode knowledge base — shared across all VentraPOS businesses.
 * Stores product metadata (no prices) so unknown scans can pre-fill Add Product forms.
 */
export const globalBarcodeCatalog = pgTable(
    "global_barcode_catalog",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        /** Canonical normalized barcode (digits for retail codes). */
        barcode: varchar("barcode", { length: 100 }).notNull().unique(),
        productName: varchar("product_name", { length: 255 }).notNull(),
        description: text("description"),
        imageSrc: text("image_src"),
        unit: varchar("unit", { length: 20 }),
        sourceBusinessId: uuid("source_business_id").references(() => businesses.id, {
            onDelete: "set null",
        }),
        sourceBusinessName: varchar("source_business_name", { length: 255 }),
        contributionCount: integer("contribution_count").default(1).notNull(),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (t) => [
        index("global_barcode_catalog_barcode_idx").on(t.barcode),
        index("global_barcode_catalog_product_name_idx").on(t.productName),
        index("global_barcode_catalog_updated_at_idx").on(t.updatedAt),
    ],
);

/** Product Variations (Sizes, Colors, Extras etc.) */
export const productVariations = pgTable(
    "product_variations",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        productId: uuid("product_id")
            .notNull()
            .references(() => products.id, { onDelete: "cascade" }),
        name: varchar("name", { length: 255 }).notNull(), // e.g. "XL", "Blue", "Extra Cheese"
        type: varchar("type", { length: 100 }).notNull(), // e.g. "size", "color", "extras"
        priceGhs: decimal("price_ghs", { precision: 12, scale: 2 }), // Optional override
        stock: integer("stock").default(0).notNull(),
        stockReserved: integer("stock_reserved").default(0).notNull(),
        sku: varchar("sku", { length: 100 }),
        barcode: varchar("barcode", { length: 100 }),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (t) => [
        index("product_variations_product_id_idx").on(t.productId),
        index("product_variations_barcode_idx").on(t.barcode),
    ]
);
