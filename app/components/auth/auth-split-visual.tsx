import Image from "next/image";
import { BrandLockup } from "@/app/components/brand-mark";

export function AuthSplitVisual({
  lightSrc,
  darkSrc,
  alt,
  subtitle,
}: {
  lightSrc: string;
  darkSrc: string;
  alt: string;
  subtitle: string;
}) {
  return (
    <aside className="relative hidden flex-shrink-0 flex-col overflow-hidden bg-gradient-to-br from-[#003527] via-[#064e3b] to-[#00281d] text-white lg:flex lg:min-h-screen lg:w-[46%] lg:max-w-[560px]">
      {/* Decorative glows and rings */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 -top-24 size-[26rem] rounded-full bg-[#6ffbbe]/20 blur-[100px]" />
        <div className="absolute -bottom-32 -right-20 size-[24rem] rounded-full bg-[#ffc220]/15 blur-[110px]" />
        <div className="absolute left-1/2 top-[55%] size-[30rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.07]" />
        <div className="absolute left-1/2 top-[55%] size-[40rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.05]" />
        <div
          className="absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage: "radial-gradient(rgba(255,255,255,0.6) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />
      </div>

      <div className="relative flex flex-1 flex-col px-8 pb-10 pt-10 lg:px-12 lg:pb-12 lg:pt-14">
        <BrandLockup size={32} wordClassName="text-lg text-white" />
        <p className="mt-4 max-w-[18rem] font-[family-name:var(--font-display)] text-[22px] font-semibold leading-tight text-white">
          {subtitle}
        </p>

        <div className="flex min-h-0 flex-1 flex-col items-center justify-center py-10 lg:py-16">
          <div className="relative mx-auto w-full max-w-[17rem] lg:max-w-[22rem]">
            <Image
              src={lightSrc}
              alt={alt}
              width={900}
              height={700}
              priority
              sizes="(max-width: 640px) 60vw, (max-width: 1024px) 240px, 296px"
              className="h-auto w-full select-none object-contain dark:hidden"
              style={{
                filter:
                  "drop-shadow(0 28px 56px rgba(0,0,0,0.12)) drop-shadow(0 12px 24px rgba(0,0,0,0.06))",
              }}
            />
            <Image
              src={darkSrc}
              alt={alt}
              width={900}
              height={700}
              priority
              sizes="(max-width: 640px) 60vw, (max-width: 1024px) 240px, 296px"
              className="hidden h-auto w-full select-none object-contain dark:block"
              style={{
                filter:
                  "drop-shadow(0 32px 64px rgba(0,0,0,0.45)) drop-shadow(0 16px 32px rgba(0,0,0,0.25))",
              }}
            />
          </div>
        </div>

        <ul className="grid grid-cols-3 gap-3 text-[12px] leading-snug text-white/75">
          {["Sell fast at the till", "Know your stock", "Manage your staff"].map((item) => (
            <li key={item} className="rounded-2xl border border-white/10 bg-white/[0.06] px-3 py-3 backdrop-blur">
              <span className="mb-1.5 block size-1.5 rounded-full bg-[#6ffbbe]" />
              {item}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
