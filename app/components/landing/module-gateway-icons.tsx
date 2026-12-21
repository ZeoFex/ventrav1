import type { ReactNode } from "react";

type IconProps = { className?: string };

function Pictogram({ className, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 80 80"
      className={className}
      aria-hidden
      fill="none"
    >
      {children}
    </svg>
  );
}

export function AccountIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <circle cx="40" cy="26" r="12" fill="#F2C7A4" />
      <path d="M22 62c2-14 10-20 18-20s16 6 18 20" fill="#2F6FED" />
      <path d="M28 62c1.5-9 6.5-13 12-13s10.5 4 12 13" fill="#4C86F5" />
      <circle cx="54" cy="50" r="11" fill="#F4B942" />
      <circle cx="54" cy="50" r="4.2" fill="none" stroke="#8A5A00" strokeWidth="2.2" />
      <path d="M54 43.2v2.2M54 54.6v2.2M47.2 50h2.2M58.6 50h2.2" stroke="#8A5A00" strokeWidth="2.2" strokeLinecap="round" />
    </Pictogram>
  );
}

export function InventoryIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <path d="M16 30 40 18l24 12-24 12-24-12Z" fill="#E8B15A" />
      <path d="M16 30v24l24 12V42L16 30Z" fill="#C9842A" />
      <path d="M64 30v24L40 66V42l24-12Z" fill="#A86A1C" />
      <path d="M40 18v24" stroke="#F6D7A2" strokeWidth="2" />
      <path d="M28 36.5 40 42.5 52 36.5" stroke="#F6D7A2" strokeWidth="2" />
    </Pictogram>
  );
}

export function PosIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <rect x="18" y="14" width="44" height="30" rx="4" fill="#2B3A4A" />
      <rect x="22" y="18" width="36" height="20" rx="2" fill="#7ED0FF" />
      <path d="M28 28h16M28 33h10" stroke="#1D4E6B" strokeWidth="2" strokeLinecap="round" />
      <rect x="14" y="46" width="52" height="18" rx="4" fill="#D9DEE5" />
      <rect x="20" y="51" width="18" height="8" rx="2" fill="#8B95A3" />
      <circle cx="50" cy="55" r="3.2" fill="#E24B4B" />
      <circle cx="58" cy="55" r="3.2" fill="#3CB371" />
    </Pictogram>
  );
}

export function SalesIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <path d="M24 12h26l10 10v46H24V12Z" fill="#F7F4EC" stroke="#C9C1B2" strokeWidth="2" />
      <path d="M50 12v10h10" fill="#E7E0D2" />
      <path d="M32 32h24M32 40h24M32 48h16" stroke="#7A7468" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="54" cy="56" r="10" fill="#2FA36B" />
      <text x="54" y="60.5" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="700" fontFamily="Arial, sans-serif">$</text>
    </Pictogram>
  );
}

export function CustomersIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <circle cx="30" cy="28" r="10" fill="#F0C2A0" />
      <circle cx="50" cy="30" r="9" fill="#E2B08A" />
      <path d="M14 64c2-13 9-19 16-19s14 6 16 19" fill="#3D7EA6" />
      <path d="M38 64c1.5-11 7-16 13-16s12 5 14 16" fill="#5B9BC0" />
    </Pictogram>
  );
}

export function ShopIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <path d="M14 30h52l-4 12H18L14 30Z" fill="#E4574D" />
      <path d="M18 30c0 6 4 10 8 10s8-4 8-10c0 6 4 10 8 10s8-4 8-10c0 6 4 10 8 10s8-4 8-10" fill="#F4F0E8" />
      <rect x="18" y="42" width="44" height="24" fill="#F3E6C8" />
      <rect x="34" y="50" width="12" height="16" fill="#6B4A2B" />
      <rect x="22" y="48" width="8" height="8" fill="#7EC8E3" />
      <rect x="50" y="48" width="8" height="8" fill="#7EC8E3" />
    </Pictogram>
  );
}

export function FinanceIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <path d="M16 34 40 18l24 16v4H16v-4Z" fill="#3E8F6A" />
      <rect x="20" y="38" width="8" height="22" fill="#D9E8DF" />
      <rect x="36" y="38" width="8" height="22" fill="#D9E8DF" />
      <rect x="52" y="38" width="8" height="22" fill="#D9E8DF" />
      <rect x="16" y="60" width="48" height="6" rx="1" fill="#2F6B50" />
      <circle cx="58" cy="24" r="10" fill="#F4B942" />
      <text x="58" y="28.5" textAnchor="middle" fill="#8A5A00" fontSize="13" fontWeight="700" fontFamily="Arial, sans-serif">$</text>
    </Pictogram>
  );
}

export function ReportsIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <rect x="14" y="16" width="52" height="48" rx="4" fill="#F4F7FB" stroke="#C5D0DC" strokeWidth="2" />
      <rect x="22" y="42" width="8" height="14" rx="1.5" fill="#4C86F5" />
      <rect x="34" y="32" width="8" height="24" rx="1.5" fill="#2FA36B" />
      <rect x="46" y="26" width="8" height="30" rx="1.5" fill="#F0A202" />
      <path d="M22 28h16" stroke="#8AA0B5" strokeWidth="2.4" strokeLinecap="round" />
    </Pictogram>
  );
}

export function MarketingIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <path d="M18 34h10l24-12v36L28 46H18V34Z" fill="#E4574D" />
      <path d="M52 28c6 3 10 8 10 12s-4 9-10 12" stroke="#F0A202" strokeWidth="3" strokeLinecap="round" />
      <path d="M28 46v12c0 3 2 5 5 5h3" stroke="#8A3A34" strokeWidth="3" strokeLinecap="round" />
      <rect x="14" y="34" width="8" height="12" rx="2" fill="#C4453C" />
    </Pictogram>
  );
}

export function PricesIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <path d="M18 22h28l16 16-22 22-22-22V22Z" fill="#F4B942" />
      <path d="M24 28h18l12 12-16 16-14-14V28Z" fill="#F7D27A" />
      <circle cx="32" cy="34" r="3.2" fill="#8A5A00" />
      <path d="M42 48h16l10 10-14 14-12-12V48Z" fill="#2FA36B" />
      <circle cx="50" cy="56" r="2.6" fill="#E8FFF4" />
    </Pictogram>
  );
}

export function FeaturesIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <rect x="14" y="14" width="24" height="24" rx="5" fill="#4C86F5" />
      <rect x="42" y="14" width="24" height="24" rx="5" fill="#2FA36B" />
      <rect x="14" y="42" width="24" height="24" rx="5" fill="#F0A202" />
      <rect x="42" y="42" width="24" height="24" rx="5" fill="#E4574D" />
    </Pictogram>
  );
}

export function HomepageIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <path d="M12 38 40 16l28 22v4H12v-4Z" fill="#E4574D" />
      <rect x="20" y="40" width="40" height="26" fill="#F3E6C8" />
      <rect x="34" y="48" width="12" height="18" fill="#6B4A2B" />
      <rect x="24" y="46" width="8" height="8" fill="#7EC8E3" />
      <rect x="48" y="46" width="8" height="8" fill="#7EC8E3" />
    </Pictogram>
  );
}

export const MODULE_PICTOGRAMS = {
  account: AccountIcon,
  inventory: InventoryIcon,
  pos: PosIcon,
  sales: SalesIcon,
  customers: CustomersIcon,
  shop: ShopIcon,
  finance: FinanceIcon,
  reports: ReportsIcon,
  marketing: MarketingIcon,
} as const;
