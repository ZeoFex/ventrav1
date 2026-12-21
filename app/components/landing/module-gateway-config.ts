export type GatewayAccess = "public" | "account";

/** Icon keys resolved to lucide icons in module-gateway.tsx. */
export type NavigatorIconKey =
  | "customerOrders"
  | "makeSale"
  | "receipts"
  | "customers"
  | "held"
  | "scan"
  | "refunds"
  | "endOfDay"
  | "products"
  | "stockTake"
  | "inventory"
  | "suppliers"
  | "categories"
  | "barcodes"
  | "tags"
  | "expiring"
  | "expenses"
  | "schedules"
  | "pnl"
  | "reminders"
  | "staff"
  | "branches"
  | "security"
  | "profile";

export type NavigatorTile = {
  id: string;
  label: string;
  href: string;
  icon: NavigatorIconKey;
  /** Draw a solid arrow to the next tile in the same row. */
  arrowRight?: boolean;
  /** Draw a dashed arrow to the tile directly below. */
  arrowDown?: boolean;
};

export type NavigatorGroup = {
  id: string;
  label: string;
  /** Tiles laid out in rows of four. */
  rows: NavigatorTile[][];
  tone: "green" | "blue" | "amber" | "violet";
};

/** The main Navigator panel, grouped the way work moves through a shop. */
export const NAVIGATOR_GROUPS: NavigatorGroup[] = [
  {
    id: "pos",
    label: "Point of Sale",
    tone: "green",
    rows: [
      [
        { id: "customer-orders", label: "Customer Orders", href: "/dashboard/pos/customer-orders", icon: "customerOrders", arrowRight: true, arrowDown: true },
        { id: "make-sale", label: "Make a Sale", href: "/dashboard/pos/sale", icon: "makeSale", arrowRight: true, arrowDown: true },
        { id: "receipts", label: "Sales History", href: "/dashboard/pos/receipts", icon: "receipts", arrowRight: true },
        { id: "customers", label: "Customer List", href: "/dashboard/customers", icon: "customers" },
      ],
      [
        { id: "scan", label: "Scan & Sell", href: "/dashboard/pos/scan", icon: "scan" },
        { id: "held", label: "Held Receipts", href: "/dashboard/pos/held", icon: "held" },
        { id: "refunds", label: "Refunds", href: "/dashboard/sales/refunds", icon: "refunds" },
        { id: "end-of-day", label: "End of Day", href: "/dashboard/reports/z-report", icon: "endOfDay" },
      ],
    ],
  },
  {
    id: "stock",
    label: "Inventory",
    tone: "amber",
    rows: [
      [
        { id: "suppliers", label: "Suppliers", href: "/dashboard/suppliers", icon: "suppliers", arrowRight: true, arrowDown: true },
        { id: "products", label: "Products", href: "/dashboard/products", icon: "products", arrowRight: true, arrowDown: true },
        { id: "stock", label: "Stock Levels", href: "/dashboard/inventory", icon: "inventory", arrowRight: true },
        { id: "stock-take", label: "Stock Take", href: "/dashboard/inventory/stock-take", icon: "stockTake" },
      ],
      [
        { id: "expiring", label: "Expiring Items", href: "/dashboard/inventory/expiring", icon: "expiring" },
        { id: "categories", label: "Categories", href: "/dashboard/products/categories", icon: "categories" },
        { id: "barcodes", label: "Barcodes", href: "/dashboard/products/barcodes", icon: "barcodes" },
        { id: "tags", label: "Product Tags", href: "/dashboard/products/tags", icon: "tags" },
      ],
    ],
  },
  {
    id: "money",
    label: "Finance",
    tone: "blue",
    rows: [
      [
        { id: "expenses", label: "Expenses", href: "/dashboard/finance/expenses", icon: "expenses", arrowRight: true },
        { id: "schedules", label: "Recurring Costs", href: "/dashboard/finance/expense-schedules", icon: "schedules", arrowRight: true },
        { id: "pnl", label: "Profit & Loss", href: "/dashboard/finance/pnl", icon: "pnl" },
        { id: "reminders", label: "Reminders", href: "/dashboard/finance/reminders", icon: "reminders" },
      ],
    ],
  },
  {
    id: "team",
    label: "Staff",
    tone: "violet",
    rows: [
      [
        { id: "staff", label: "Staff List", href: "/dashboard/staff", icon: "staff" },
        { id: "branches", label: "Branches", href: "/dashboard/branches", icon: "branches" },
        { id: "security", label: "Security", href: "/dashboard/settings/security", icon: "security" },
        { id: "profile", label: "My Profile", href: "/dashboard/settings/profile", icon: "profile" },
      ],
    ],
  },
];

/** The Operations column on the right of the Navigator. */
export const NAVIGATOR_OPERATIONS = [
  { id: "reports", label: "Reports", href: "/dashboard/reports/sales-summary", access: "account" },
  { id: "sales", label: "Sales Overview", href: "/dashboard/sales/overview", access: "account" },
  { id: "shop", label: "Online Shop", href: "/shop", access: "public" },
  { id: "marketing", label: "Discounts", href: "/dashboard/marketing/discounts", access: "account" },
  { id: "finance", label: "Financial Center", href: "/dashboard/finance", access: "account" },
  { id: "account", label: "Preferences", href: "/dashboard/settings", access: "account" },
] as const satisfies ReadonlyArray<{ id: string; label: string; href: string; access: GatewayAccess }>;

/** Big buttons in the left rail, for the jobs done many times a day. */
export const NAVIGATOR_QUICK_ACTIONS = [
  { id: "sale", label: "Make a Sale", href: "/dashboard/pos/sale" },
  { id: "add-product", label: "Add Product", href: "/dashboard/products/new" },
  { id: "products", label: "Item List", href: "/dashboard/products" },
  { id: "customers", label: "Customer List", href: "/dashboard/customers" },
  { id: "reports", label: "Reports", href: "/dashboard/reports" },
  { id: "eod", label: "End of Day", href: "/dashboard/reports/z-report" },
] as const;

/** Public shortcuts shown in the welcome panel. */
export const GATEWAY_NAV = [
  { id: "prices", label: "Prices", summary: "Plans and monthly packages", href: "/pricing" },
  { id: "features", label: "Features", summary: "What each plan includes", href: "/features" },
  { id: "homepage", label: "Homepage", summary: "VentraPOS overview", href: "/home" },
] as const;

export function gatewayDestination(
  href: string,
  access: GatewayAccess,
  isAuthenticated: boolean,
) {
  if (access === "public" || isAuthenticated) return href;
  return `/login?next=${encodeURIComponent(href)}`;
}

export function isSafeNextPath(value: string | undefined | null) {
  if (!value) return false;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("://")) return false;
  return (
    value === "/shop" ||
    value === "/customer" ||
    value === "/home" ||
    value === "/onboarding" ||
    value.startsWith("/dashboard")
  );
}
