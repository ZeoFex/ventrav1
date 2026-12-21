import type { ReactNode } from "react";
import type { NavigatorIconKey } from "./module-gateway-config";
import { CustomersIcon } from "./module-gateway-icons";

type IconProps = { className?: string };

/** Same 80×80 grid as module-gateway-icons, with a soft floor shadow for depth. */
function Pictogram({ className, children }: IconProps & { children: ReactNode }) {
  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden fill="none">
      <ellipse cx="40" cy="71" rx="24" ry="3.5" fill="#000" opacity="0.12" />
      {children}
    </svg>
  );
}

function CustomerOrdersIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <rect x="18" y="14" width="40" height="52" rx="4" fill="#B9773A" />
      <rect x="22" y="20" width="32" height="42" rx="2" fill="#FBFAF6" />
      <rect x="30" y="10" width="16" height="8" rx="2" fill="#8A97A6" />
      <circle cx="31" cy="32" r="5" fill="#F0C2A0" />
      <path d="M24 46c1-6 4-8 7-8s6 2 7 8" fill="#3D7EA6" />
      <path d="M41 30h9M41 36h9M26 52h24M26 57h16" stroke="#9AA3AD" strokeWidth="2" strokeLinecap="round" />
      <path d="M54 20h12l-3 5 3 5H54V20Z" fill="#E24B4B" />
      <path d="M54 18v24" stroke="#7A2A2A" strokeWidth="2" />
    </Pictogram>
  );
}

function MakeSaleIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <rect x="30" y="8" width="18" height="16" fill="#FBFAF6" stroke="#C9C1B2" strokeWidth="1.5" />
      <path d="M34 13h10M34 17h7" stroke="#9AA3AD" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M20 24h40l4 24H16l4-24Z" fill="#3A4D61" />
      <rect x="24" y="27" width="22" height="10" rx="1.5" fill="#7ED0FF" />
      <text x="35" y="35" fill="#0D3B57" fontSize="8" fontWeight="700" fontFamily="Arial, sans-serif" textAnchor="middle">12.50</text>
      <g fill="#D9DEE5">
        <rect x="49" y="28" width="4" height="3" rx="0.8" /><rect x="55" y="28" width="4" height="3" rx="0.8" />
        <rect x="49" y="33" width="4" height="3" rx="0.8" /><rect x="55" y="33" width="4" height="3" rx="0.8" />
        <rect x="22" y="40" width="5" height="3" rx="0.8" /><rect x="29" y="40" width="5" height="3" rx="0.8" />
        <rect x="36" y="40" width="5" height="3" rx="0.8" /><rect x="43" y="40" width="5" height="3" rx="0.8" />
      </g>
      <rect x="51" y="39" width="8" height="5" rx="1" fill="#3CB371" />
      <rect x="12" y="48" width="56" height="18" rx="3" fill="#C9D1DB" />
      <rect x="12" y="48" width="56" height="4" fill="#AEB8C4" />
      <rect x="30" y="56" width="20" height="4" rx="2" fill="#6F7B89" />
    </Pictogram>
  );
}

function SalesHistoryIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <path d="M26 14h28v48l-4-3-4 3-4-3-4 3-4-3-4 3-4-3V14Z" fill="#E7E0D2" transform="translate(6 -2)" />
      <path d="M20 16h30v48l-5-3-5 3-5-3-5 3-5-3-5 3V16Z" fill="#FBFAF6" stroke="#C9C1B2" strokeWidth="1.5" />
      <path d="M26 26h18M26 32h18M26 38h12" stroke="#7A7468" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="54" cy="50" r="13" fill="#2F6FED" />
      <circle cx="54" cy="50" r="10" fill="#EAF1FF" />
      <path d="M54 43v7l5 3" stroke="#2F6FED" strokeWidth="2.6" strokeLinecap="round" />
    </Pictogram>
  );
}

function HeldReceiptsIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <path d="M20 12h32v52l-5-3-5 3-5-3-5 3-5-3-6 3V12Z" fill="#FBFAF6" stroke="#C9C1B2" strokeWidth="1.5" />
      <path d="M27 22h18M27 28h18M27 34h12" stroke="#7A7468" strokeWidth="2.2" strokeLinecap="round" />
      <rect x="32" y="8" width="8" height="12" rx="2" fill="#8A97A6" />
      <circle cx="54" cy="50" r="13" fill="#F0A202" />
      <rect x="49" y="44" width="3.6" height="12" rx="1" fill="#fff" />
      <rect x="55.4" y="44" width="3.6" height="12" rx="1" fill="#fff" />
    </Pictogram>
  );
}

function ScanIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <rect x="10" y="40" width="34" height="24" rx="2" fill="#FBFAF6" stroke="#C9C1B2" strokeWidth="1.5" />
      <g fill="#2B3A4A">
        <rect x="14" y="44" width="2" height="14" /><rect x="18" y="44" width="1" height="14" />
        <rect x="21" y="44" width="3" height="14" /><rect x="26" y="44" width="1" height="14" />
        <rect x="29" y="44" width="2" height="14" /><rect x="33" y="44" width="1" height="14" />
        <rect x="36" y="44" width="3" height="14" />
      </g>
      <path d="M48 16 30 50" stroke="#FF3B3B" strokeWidth="2" opacity="0.8" />
      <path d="M44 10h20a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H50l-6-6v-10Z" fill="#F0A202" />
      <path d="M54 26h10l-4 30a3 3 0 0 1-3 3h-2a3 3 0 0 1-3-3l2-30Z" fill="#3A4D61" />
      <rect x="42" y="12" width="6" height="10" rx="1" fill="#FF6B6B" />
    </Pictogram>
  );
}

function RefundsIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <path d="M22 12h30v52l-5-3-5 3-5-3-5 3-5-3-5 3V12Z" fill="#FBFAF6" stroke="#C9C1B2" strokeWidth="1.5" />
      <path d="M28 22h18M28 28h18M28 34h10" stroke="#7A7468" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="54" cy="50" r="13" fill="#E24B4B" />
      <path d="M60 54a7 7 0 1 1-2-8" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M53 43h6v6" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </Pictogram>
  );
}

function EndOfDayIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <rect x="18" y="12" width="36" height="54" rx="5" fill="#3A4D61" />
      <rect x="22" y="17" width="28" height="11" rx="1.5" fill="#B8E6C9" />
      <text x="47" y="26" fill="#1D5A36" fontSize="8" fontWeight="700" fontFamily="Arial, sans-serif" textAnchor="end">940.00</text>
      <g fill="#D9DEE5">
        {[0, 1, 2].map((r) =>
          [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={23 + c * 9} y={33 + r * 9} width="7" height="6" rx="1.2" />),
        )}
      </g>
      <rect x="23" y="60" width="16" height="3" rx="1" fill="#D9DEE5" />
      <rect x="41" y="60" width="7" height="3" rx="1" fill="#F0A202" />
      <circle cx="58" cy="22" r="10" fill="#1E2C5A" />
      <path d="M61 15a8 8 0 1 0 2 12 6.5 6.5 0 0 1-2-12Z" fill="#F7D27A" />
    </Pictogram>
  );
}

function ProductsIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <path d="M12 30 36 18l24 12-24 12-24-12Z" fill="#E8B15A" />
      <path d="M12 30v24l24 12V42L12 30Z" fill="#C9842A" />
      <path d="M60 30v24L36 66V42l24-12Z" fill="#A86A1C" />
      <path d="M24 24l24 12v8" stroke="#F6D7A2" strokeWidth="3" />
      <path d="M50 40h14l6 6-10 10-10-10V40Z" fill="#2FA36B" />
      <circle cx="56" cy="46" r="2.2" fill="#E8FFF4" />
    </Pictogram>
  );
}

function StockLevelsIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <rect x="10" y="12" width="4" height="54" fill="#6F7B89" />
      <rect x="66" y="12" width="4" height="54" fill="#6F7B89" />
      <rect x="10" y="30" width="60" height="3" fill="#8A97A6" />
      <rect x="10" y="50" width="60" height="3" fill="#8A97A6" />
      <rect x="17" y="16" width="14" height="14" fill="#E8B15A" /><rect x="33" y="20" width="12" height="10" fill="#C9842A" />
      <rect x="47" y="14" width="16" height="16" fill="#4C86F5" />
      <rect x="17" y="38" width="10" height="12" fill="#2FA36B" /><rect x="29" y="36" width="16" height="14" fill="#E8B15A" />
      <rect x="47" y="40" width="12" height="10" fill="#E24B4B" />
      <rect x="17" y="56" width="20" height="10" fill="#C9842A" /><rect x="40" y="58" width="14" height="8" fill="#4C86F5" />
    </Pictogram>
  );
}

function StockTakeIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <rect x="16" y="14" width="44" height="54" rx="4" fill="#B9773A" />
      <rect x="20" y="20" width="36" height="44" rx="2" fill="#FBFAF6" />
      <rect x="30" y="10" width="16" height="8" rx="2" fill="#8A97A6" />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x="24" y={26 + i * 12} width="8" height="8" rx="1.5" fill="#E3F5EA" stroke="#2FA36B" strokeWidth="1.5" />
          <path d={`M25.5 ${30 + i * 12}l2 2 3.5-4`} stroke="#2FA36B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d={`M36 ${30 + i * 12}h16`} stroke="#9AA3AD" strokeWidth="2" strokeLinecap="round" />
        </g>
      ))}
      <path d="M58 40 66 32l4 4-8 8-5 1 1-5Z" fill="#F0A202" />
    </Pictogram>
  );
}

function SuppliersIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <rect x="8" y="22" width="40" height="32" rx="2" fill="#E8B15A" />
      <path d="M16 30h24" stroke="#A86A1C" strokeWidth="2" />
      <path d="M48 32h12l10 12v10H48V32Z" fill="#E24B4B" />
      <path d="M52 36h7l6 8H52v-8Z" fill="#7ED0FF" />
      <rect x="8" y="52" width="62" height="6" rx="1" fill="#4A5868" />
      <circle cx="22" cy="60" r="6" fill="#2B3A4A" /><circle cx="22" cy="60" r="2.4" fill="#C9D1DB" />
      <circle cx="58" cy="60" r="6" fill="#2B3A4A" /><circle cx="58" cy="60" r="2.4" fill="#C9D1DB" />
    </Pictogram>
  );
}

function ExpiringIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <rect x="12" y="16" width="44" height="46" rx="4" fill="#FBFAF6" stroke="#C5D0DC" strokeWidth="2" />
      <rect x="12" y="16" width="44" height="12" rx="4" fill="#E24B4B" />
      <rect x="20" y="10" width="4" height="10" rx="2" fill="#6F7B89" /><rect x="44" y="10" width="4" height="10" rx="2" fill="#6F7B89" />
      <g fill="#C5D0DC">
        {[0, 1, 2].map((r) =>
          [0, 1, 2, 3].map((c) => <rect key={`${r}${c}`} x={17 + c * 9} y={33 + r * 8} width="6" height="5" rx="1" />),
        )}
      </g>
      <path d="M58 38 72 64H44l14-26Z" fill="#F0A202" />
      <rect x="56.5" y="47" width="3" height="9" rx="1.5" fill="#fff" />
      <circle cx="58" cy="60" r="1.8" fill="#fff" />
    </Pictogram>
  );
}

function CategoriesIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <path d="M10 22h20l5 5h27v6H10V22Z" fill="#D99A2B" />
      <rect x="18" y="26" width="36" height="10" fill="#FBFAF6" />
      <rect x="22" y="22" width="30" height="10" fill="#EAF1FF" />
      <path d="M10 32h56l-4 32H14L10 32Z" fill="#F4B942" />
      <path d="M10 32h56l-1 6H11l-1-6Z" fill="#F7D27A" />
      <rect x="30" y="44" width="16" height="6" rx="1.5" fill="#B9773A" />
    </Pictogram>
  );
}

/** [x, width] of each bar, packed left to right from x = 18. */
const BARCODE_BARS = [2, 1, 3, 1, 2, 1, 1, 3, 2, 1, 2, 3, 1, 2].reduce<Array<[number, number]>>(
  (bars, w) => {
    const last = bars.at(-1);
    return [...bars, [last ? last[0] + last[1] + 1.6 : 18, w]];
  },
  [],
);

function BarcodesIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <rect x="12" y="18" width="56" height="44" rx="4" fill="#FBFAF6" stroke="#C5D0DC" strokeWidth="2" />
      <g fill="#2B3A4A">
        {BARCODE_BARS.map(([x, w]) => (
          <rect key={x} x={x} y="24" width={w} height="26" />
        ))}
      </g>
      <text x="40" y="58" fill="#4A5868" fontSize="7" fontFamily="Arial, sans-serif" textAnchor="middle">6 001234 567890</text>
      <circle cx="62" cy="20" r="7" fill="#2F6FED" />
      <path d="M59 20h6M62 17v6" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
    </Pictogram>
  );
}

function ProductTagsIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <path d="M12 18h26l22 22-20 20-28-28V18Z" fill="#4C86F5" />
      <path d="M22 28h22l18 18-16 16-24-24V28Z" fill="#E24B4B" />
      <circle cx="30" cy="36" r="3.4" fill="#FBFAF6" />
      <path d="M38 46l8 8M44 42l6 6" stroke="#FFD5D5" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M30 36c-8-6-14-14-10-22" stroke="#8A5A00" strokeWidth="1.6" fill="none" />
    </Pictogram>
  );
}

function ExpensesIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <rect x="22" y="14" width="34" height="18" rx="2" fill="#7CC59A" transform="rotate(-10 39 23)" />
      <rect x="26" y="18" width="34" height="18" rx="2" fill="#2FA36B" transform="rotate(4 43 27)" />
      <circle cx="43" cy="27" r="5" fill="#B8E6C9" />
      <rect x="10" y="30" width="58" height="36" rx="6" fill="#8A4B22" />
      <rect x="10" y="30" width="58" height="8" rx="4" fill="#A55E2E" />
      <path d="M50 44h18v14H50a7 7 0 0 1 0-14Z" fill="#6B3818" />
      <circle cx="53" cy="51" r="3" fill="#F4B942" />
    </Pictogram>
  );
}

function RecurringCostsIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <rect x="10" y="16" width="42" height="44" rx="4" fill="#FBFAF6" stroke="#C5D0DC" strokeWidth="2" />
      <rect x="10" y="16" width="42" height="11" rx="4" fill="#2F6FED" />
      <rect x="18" y="10" width="4" height="10" rx="2" fill="#6F7B89" /><rect x="40" y="10" width="4" height="10" rx="2" fill="#6F7B89" />
      <text x="31" y="50" fill="#2F6FED" fontSize="18" fontWeight="700" fontFamily="Arial, sans-serif" textAnchor="middle">1</text>
      <circle cx="56" cy="52" r="14" fill="#2FA36B" />
      <path d="M48 50a8 8 0 0 1 14-4M64 54a8 8 0 0 1-14 4" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M62 41v5h-5M50 63v-5h5" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </Pictogram>
  );
}

function ProfitLossIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <rect x="10" y="12" width="60" height="44" rx="3" fill="#F4F7FB" stroke="#C5D0DC" strokeWidth="2" />
      <path d="M18 46h44M18 36h44M18 26h44" stroke="#E1E7EE" strokeWidth="1.5" />
      <path d="M18 44l10-8 8 4 10-12 8 4 8-10" stroke="#2FA36B" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M18 30l10 6 8 2 10 4 8-2 8 4" stroke="#E24B4B" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="3 3" />
      <path d="M36 56v8M44 56v8M28 66h24" stroke="#6F7B89" strokeWidth="3" strokeLinecap="round" />
    </Pictogram>
  );
}

function RemindersIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <path d="M40 12c-11 0-18 8-18 19v12l-6 9h48l-6-9V31c0-11-7-19-18-19Z" fill="#F4B942" />
      <path d="M28 30c0-7 4-12 10-13" stroke="#FBE3A0" strokeWidth="3" strokeLinecap="round" />
      <rect x="14" y="50" width="52" height="6" rx="3" fill="#D99A2B" />
      <circle cx="40" cy="61" r="6" fill="#B9773A" />
      <circle cx="58" cy="18" r="8" fill="#E24B4B" />
      <text x="58" y="22" fill="#fff" fontSize="11" fontWeight="700" fontFamily="Arial, sans-serif" textAnchor="middle">3</text>
    </Pictogram>
  );
}

function StaffIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <circle cx="34" cy="24" r="11" fill="#F0C2A0" />
      <path d="M23 21c1-8 7-11 12-11s10 3 10 10c-6 0-14-1-22 1Z" fill="#4A2E1C" />
      <path d="M14 66c2-15 10-22 20-22s18 7 20 22" fill="#3A4D61" />
      <path d="M30 44l4 8 4-8" fill="#FBFAF6" />
      <rect x="46" y="38" width="22" height="28" rx="3" fill="#FBFAF6" stroke="#2F6FED" strokeWidth="2" />
      <rect x="46" y="38" width="22" height="7" rx="3" fill="#2F6FED" />
      <circle cx="57" cy="52" r="4" fill="#F0C2A0" />
      <path d="M51 62c1-4 3-5 6-5s5 1 6 5" fill="#3D7EA6" />
    </Pictogram>
  );
}

function BranchesIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <rect x="26" y="10" width="28" height="56" rx="1" fill="#5B7FA6" />
      <g fill="#BFE3FF">
        {[0, 1, 2, 3, 4].map((r) =>
          [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={30 + c * 8} y={15 + r * 9} width="5" height="5" />),
        )}
      </g>
      <rect x="35" y="56" width="10" height="10" fill="#2B3A4A" />
      <path d="M8 40h18v26H8z" fill="#E8B15A" />
      <path d="M6 38h22l-2 6H8l-2-6Z" fill="#E24B4B" />
      <rect x="12" y="50" width="8" height="16" fill="#8A4B22" />
      <path d="M54 44h18v22H54z" fill="#E8B15A" />
      <path d="M52 42h22l-2 6H54l-2-6Z" fill="#2FA36B" />
      <rect x="59" y="54" width="8" height="12" fill="#8A4B22" />
    </Pictogram>
  );
}

function SecurityIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <path d="M40 8 64 18v18c0 16-10 26-24 32-14-6-24-16-24-32V18L40 8Z" fill="#2F6FED" />
      <path d="M40 8v60c-14-6-24-16-24-32V18L40 8Z" fill="#4C86F5" />
      <rect x="29" y="34" width="22" height="18" rx="3" fill="#F4B942" />
      <path d="M33 34v-5a7 7 0 0 1 14 0v5" stroke="#FBFAF6" strokeWidth="3.4" fill="none" />
      <circle cx="40" cy="42" r="2.6" fill="#8A5A00" />
      <rect x="39" y="43" width="2" height="5" fill="#8A5A00" />
    </Pictogram>
  );
}

function ProfileIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <rect x="10" y="16" width="60" height="46" rx="5" fill="#FBFAF6" stroke="#C5D0DC" strokeWidth="2" />
      <rect x="10" y="16" width="60" height="10" rx="5" fill="#2FA36B" />
      <circle cx="28" cy="40" r="7" fill="#F0C2A0" />
      <path d="M17 56c1-7 6-9 11-9s10 2 11 9" fill="#3D7EA6" />
      <path d="M44 36h18M44 43h18M44 50h12" stroke="#9AA3AD" strokeWidth="2.4" strokeLinecap="round" />
    </Pictogram>
  );
}

/** Settings: a silver gear with a green hub. */
export function SettingsGearIcon({ className }: IconProps) {
  const teeth = Array.from({ length: 8 }, (_, i) => i * 45);
  return (
    <Pictogram className={className}>
      <g transform="translate(40 38)">
        {teeth.map((a) => (
          <rect key={a} x="-5" y="-29" width="10" height="12" rx="2" fill="#8A97A6" transform={`rotate(${a})`} />
        ))}
        <circle r="21" fill="#AEB8C4" />
        <circle r="21" fill="url(#gear-sheen)" />
        <circle r="9" fill="#2FA36B" />
        <circle r="4" fill="#E3F5EA" />
      </g>
      <defs>
        <linearGradient id="gear-sheen" x1="0" y1="-21" x2="0" y2="21" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fff" stopOpacity="0.45" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
    </Pictogram>
  );
}

/** Online order chats: a shop bag with a speech bubble. */
export function OrderChatsIcon({ className }: IconProps) {
  return (
    <Pictogram className={className}>
      <path d="M14 30h36l-3 36H17l-3-36Z" fill="#E4574D" />
      <path d="M14 30h36l-0.6 7H14.6L14 30Z" fill="#C4453C" />
      <path d="M24 34v-8a8 8 0 0 1 16 0v8" stroke="#8A3A34" strokeWidth="3" strokeLinecap="round" />
      <path d="M42 12h26a4 4 0 0 1 4 4v16a4 4 0 0 1-4 4H56l-7 7v-7h-7a4 4 0 0 1-4-4V16a4 4 0 0 1 4-4Z" fill="#2F6FED" />
      <circle cx="49" cy="24" r="2.4" fill="#fff" />
      <circle cx="55" cy="24" r="2.4" fill="#fff" />
      <circle cx="61" cy="24" r="2.4" fill="#fff" />
    </Pictogram>
  );
}

export const NAVIGATOR_PICTOGRAMS: Record<NavigatorIconKey, (props: IconProps) => ReactNode> = {
  customerOrders: CustomerOrdersIcon,
  makeSale: MakeSaleIcon,
  receipts: SalesHistoryIcon,
  customers: CustomersIcon,
  held: HeldReceiptsIcon,
  scan: ScanIcon,
  refunds: RefundsIcon,
  endOfDay: EndOfDayIcon,
  products: ProductsIcon,
  stockTake: StockTakeIcon,
  inventory: StockLevelsIcon,
  suppliers: SuppliersIcon,
  categories: CategoriesIcon,
  barcodes: BarcodesIcon,
  tags: ProductTagsIcon,
  expiring: ExpiringIcon,
  expenses: ExpensesIcon,
  schedules: RecurringCostsIcon,
  pnl: ProfitLossIcon,
  reminders: RemindersIcon,
  staff: StaffIcon,
  branches: BranchesIcon,
  security: SecurityIcon,
  profile: ProfileIcon,
};

