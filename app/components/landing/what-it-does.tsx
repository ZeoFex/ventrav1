import { NAVIGATOR_PICTOGRAMS } from "./navigator-pictograms";

/** "What VentraPOS does" + the goal, right under the homepage hero. */
const JOBS: { icon: keyof typeof NAVIGATOR_PICTOGRAMS; title: string; body: string }[] = [
  { icon: "makeSale", title: "Sell fast", body: "Ring up sales by search or barcode scan, let customers pay later, hold a sale and print receipts." },
  { icon: "inventory", title: "Know your stock", body: "Stock updates with every sale. Spot low stock and items close to expiry before shelves go empty or goods go bad." },
  { icon: "suppliers", title: "Buy from suppliers", body: "Record deliveries, what you paid and what you still owe, with batch numbers and expiry dates." },
  { icon: "pnl", title: "See your profit", body: "Daily sales, expenses, profit and loss, and which products really make you money." },
  { icon: "staff", title: "Run your team", body: "Give each worker their own login and role, across one branch or many." },
  { icon: "customerOrders", title: "Sell online too", body: "Your products appear on your own online shop page, and orders come straight into VentraPOS." },
];

export function LandingWhatItDoes() {
  return (
    <section aria-labelledby="what-it-does" className="bg-background px-4 py-16 sm:px-6 md:py-24 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <p className="text-center text-xs font-semibold uppercase tracking-[0.2em] text-[#006c49] dark:text-[#6ffbbe]">
          What VentraPOS does
        </p>
        <h2
          id="what-it-does"
          className="mx-auto mt-3 max-w-[24ch] text-center font-[family-name:var(--font-display)] text-[clamp(1.6rem,3.5vw,2.4rem)] font-semibold leading-tight tracking-tight"
        >
          Everything a shop does in a day, in one app
        </h2>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {JOBS.map((job) => {
            const Icon = NAVIGATOR_PICTOGRAMS[job.icon];
            return (
              <div
                key={job.title}
                className="flex gap-4 rounded-2xl border border-[#e5e5e5] bg-white p-5 shadow-[0_8px_24px_-18px_rgba(0,53,39,0.35)] dark:border-white/[0.08] dark:bg-white/[0.03]"
              >
                <Icon className="size-12 shrink-0" />
                <div>
                  <h3 className="font-[family-name:var(--font-display)] text-[16px] font-semibold">{job.title}</h3>
                  <p className="mt-1 text-[14px] leading-relaxed text-muted-foreground">{job.body}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-10 rounded-3xl bg-gradient-to-br from-[#003527] to-[#006c49] px-6 py-8 text-white sm:px-10 sm:py-10">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#95f5cf]">Our goal</p>
          <p className="mt-3 max-w-3xl font-[family-name:var(--font-display)] text-[clamp(1.2rem,2.4vw,1.6rem)] font-semibold leading-snug">
            Give every shop, from a corner kiosk to a pharmacy chain, the same tools big supermarkets use, at a price a
            small shop can pay.
          </p>
          <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-white/80">
            Start free, grow into more branches when you are ready, and keep selling even when the internet
            goes off.
          </p>
        </div>
      </div>
    </section>
  );
}
