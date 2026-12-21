import type { ReactNode } from "react";
import type { DashboardNavIconId } from "./dashboard-nav-config";
import {
  CustomersIcon,
  FinanceIcon,
  HomepageIcon,
  MarketingIcon,
  ReportsIcon,
  SalesIcon,
} from "@/app/components/landing/module-gateway-icons";
import {
  NAVIGATOR_PICTOGRAMS,
  OrderChatsIcon,
  SettingsGearIcon,
} from "@/app/components/landing/navigator-pictograms";

type Pictogram = (props: { className?: string }) => ReactNode;

/** Full-colour pictograms for the sidebar, the same set as the module Navigator. */
const SIDEBAR_PICTOGRAMS: Record<DashboardNavIconId, Pictogram> = {
  home: HomepageIcon,
  pos: NAVIGATOR_PICTOGRAMS.makeSale,
  sales: SalesIcon,
  products: NAVIGATOR_PICTOGRAMS.products,
  contacts: CustomersIcon,
  staff: NAVIGATOR_PICTOGRAMS.staff,
  finance: FinanceIcon,
  branches: NAVIGATOR_PICTOGRAMS.branches,
  reports: ReportsIcon,
  marketing: MarketingIcon,
  ecommerce: OrderChatsIcon,
  settings: SettingsGearIcon,
};

export function SidebarNavIcon({ id }: { id: DashboardNavIconId }) {
  const Icon = SIDEBAR_PICTOGRAMS[id];
  return (
    <span className="flex size-9 shrink-0 items-center justify-center" aria-hidden>
      <Icon className="size-9" />
    </span>
  );
}
