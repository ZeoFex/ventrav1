/**
 * Drawn-in-code picture for the auth pages' green panel: a shop's day in VentraPOS
 * (sales, a receipt, a low-stock alert, staff on the till). Example data only.
 */
const BARS = [38, 52, 44, 68, 57, 82, 74];
const DAYS = ["M", "T", "W", "T", "F", "S", "S"];

const glass =
  "rounded-2xl border border-white/15 bg-white/[0.08] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.55)] backdrop-blur-md";

export function AuthRetailIllustration() {
  return (
    <div aria-hidden className="relative mx-auto h-[22rem] w-full max-w-[24rem] select-none text-white">
      {/* Sales card */}
      <div className={`${glass} absolute -left-2 top-10 w-[14rem] -rotate-3 p-4`}>
        <p className="text-[11px] uppercase tracking-[0.14em] text-white/55">Today&apos;s sales</p>
        <p className="mt-1 font-[family-name:var(--font-display)] text-[26px] font-semibold leading-none">
          GH₵ 4,820
        </p>
        <p className="mt-1 text-[11px] text-[#6ffbbe]">▲ 12% on last week</p>
        <div className="mt-4 flex h-20 items-end gap-2">
          {BARS.map((h, i) => (
            <div key={i} className="flex h-full flex-1 flex-col items-center gap-1">
              <div className="relative w-full flex-1">
                <div
                  className={`absolute inset-x-0 bottom-0 rounded-md ${i === 5 ? "bg-[#ffc220]" : "bg-[#6ffbbe]/70"}`}
                  style={{ height: `${h}%` }}
                />
              </div>
              <span className="text-[9px] text-white/45">{DAYS[i]}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Receipt */}
      <div className="absolute -right-4 top-0 w-[10.5rem] rotate-[4deg] rounded-2xl bg-white p-4 text-[#0b1f18] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)]">
        <p className="text-center text-[10px] font-semibold uppercase tracking-[0.18em] text-[#006c49]">Receipt</p>
        <div className="mt-2 space-y-1.5 text-[10.5px]">
          {[
            ["Rice 5kg", "95.00"],
            ["Cooking oil 1L", "42.00"],
            ["Sugar 1kg", "18.50"],
            ["Milo 400g", "36.00"],
          ].map(([item, price]) => (
            <div key={item} className="flex justify-between gap-2">
              <span className="text-[#0b1f18]/70">{item}</span>
              <span className="tabular-nums">{price}</span>
            </div>
          ))}
        </div>
        <div className="mt-2 border-t border-dashed border-[#0b1f18]/20 pt-2">
          <div className="flex justify-between text-[11.5px] font-semibold">
            <span>Total</span>
            <span className="tabular-nums">GH₵ 191.50</span>
          </div>
          <p className="mt-1.5 inline-block rounded-full bg-[#ffc220]/25 px-2 py-0.5 text-[9.5px] font-semibold text-[#7a5a00]">
            Paid · Mobile Money
          </p>
        </div>
      </div>

      {/* Low stock alert */}
      <div className={`${glass} absolute bottom-10 right-2 flex w-[13rem] rotate-[-2deg] items-center gap-3 p-3`}>
        <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#ffc220]/20 text-[16px]">!</div>
        <div>
          <p className="text-[12px] font-semibold">Low stock</p>
          <p className="text-[11px] text-white/60">Milo 400g · 3 left</p>
        </div>
      </div>

      {/* Staff on the till */}
      <div className={`${glass} absolute bottom-2 left-6 flex items-center gap-2.5 rounded-full px-3 py-2`}>
        <span className="grid size-7 place-items-center rounded-full bg-[#6ffbbe] text-[11px] font-bold text-[#003527]">
          AM
        </span>
        <span className="text-[11.5px] text-white/80">Ama is on Till 1</span>
        <span className="size-2 rounded-full bg-[#6ffbbe]" />
      </div>
    </div>
  );
}
