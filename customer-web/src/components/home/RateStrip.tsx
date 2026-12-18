import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Coins, Gem } from 'lucide-react';
import { useSite } from '../../context/SiteContext';
import { dateTime, inr2 } from '../../lib/format';

/** Today's gold / silver rates – red-maroon card with gold trim, matching the navbar and hero buttons */
export function RateStrip() {
  const { site } = useSite();
  const g = site?.rates.GOLD_22K; const s = site?.rates.SILVER;
  const latest = [g?.effectiveAt, s?.effectiveAt].filter(Boolean).sort().pop();
  return (
    <section aria-label="Today's rates" className="relative z-10 -mt-10 sm:-mt-12">
      <div className="container-x">
        <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#C8111C] via-[#9E0A14] to-[#6A050C] p-1.5 shadow-[0_24px_50px_-22px_rgba(106,5,12,.8)] ring-1 ring-[#F5C451]/80">
          {/* soft gold glow + fine inner gold line */}
          <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#F5C451]/25 blur-3xl" aria-hidden />
          <div className="pointer-events-none absolute inset-1.5 rounded-[23px] ring-1 ring-inset ring-[#F5C451]/35" aria-hidden />

          {/* phones: stacked; tablets: two rates side by side + a full-width action row; desktop: one row */}
          <div className="relative grid items-center gap-5 p-5 sm:grid-cols-2 sm:gap-0 sm:p-0 lg:grid-cols-[1fr_1fr_auto]">
            <Rate icon={<Gem className="h-5 w-5" />} iconClass="bg-gradient-to-b from-[#FFE9A8] to-[#E3AE3A] text-[#7A0610]"
              label="Today's Gold Rate" tag="22K" value={g ? inr2(g.ratePerGram) : '—'} valueClass="gold-text" />
            <Rate icon={<Coins className="h-5 w-5" />} iconClass="bg-gradient-to-b from-white to-[#C9CED6] text-[#4B5563]" divider
              label="Today's Silver Rate" value={s ? inr2(s.ratePerGram) : '—'} valueClass="bg-gradient-to-b from-white via-[#E5E7EB] to-[#AEB4BE] bg-clip-text text-transparent" />

            <div className="flex flex-col gap-2.5 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between sm:border-t sm:border-[#F5C451]/25 sm:px-8 sm:py-4 lg:col-span-1 lg:flex-col lg:items-end lg:justify-center lg:border-t-0 lg:py-6">
              <p className="inline-flex items-center gap-2 text-xs font-semibold text-white/75">
                <span className="relative flex h-2 w-2" aria-hidden>
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#4ADE80] opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#4ADE80]" />
                </span>
                {latest ? <>Live rate · Updated {dateTime(latest)}</> : 'Live rate'}
              </p>
              <Link to="/gold-loan#calculator"
                className="group relative inline-flex items-center justify-between gap-3 overflow-hidden whitespace-nowrap rounded-full bg-gradient-to-b from-[#FFE9A8] via-[#F7CD62] to-[#E7AE36] py-1.5 pl-6 pr-1.5 text-[15px] font-bold text-[#4A070B] shadow-[0_12px_24px_-12px_rgba(0,0,0,.6)] ring-1 ring-[#FBE3A0] transition duration-300 hover:-translate-y-0.5 active:translate-y-0">
                <span className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/4 -skew-x-12 bg-white/40 transition-all duration-700 group-hover:left-[115%]" aria-hidden />
                <span className="relative">Check my eligibility</span>
                <span className="relative grid h-9 w-9 place-items-center rounded-full bg-gradient-to-b from-[#C8111C] to-[#7A0610] text-[#FFD772] transition-transform duration-300 group-hover:translate-x-0.5">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Rate({ icon, iconClass, label, tag, value, valueClass, divider = false }: {
  icon: ReactNode; iconClass: string; label: string; tag?: string; value: string; valueClass: string; divider?: boolean;
}) {
  return (
    <div className={`flex items-center gap-4 sm:px-6 sm:py-6 lg:px-8 ${divider ? 'border-t border-[#F5C451]/25 pt-5 sm:border-l sm:border-t-0' : ''}`}>
      <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl shadow-[0_8px_18px_-10px_rgba(0,0,0,.7)] ${iconClass}`}>{icon}</span>
      <div>
        <p className="whitespace-nowrap text-sm font-semibold text-white/80">
          {label}
          {tag && <span className="ml-2 rounded-full bg-[#F5C451]/20 px-2 py-0.5 text-[11px] font-bold text-[#FFD772] ring-1 ring-[#F5C451]/50">{tag}</span>}
        </p>
        <p className="mt-0.5 whitespace-nowrap text-3xl font-extrabold tabular-nums tracking-tight sm:text-2xl lg:text-3xl">
          <span className={valueClass}>{value}</span>
          <span className="text-base font-semibold text-white/60"> /g</span>
        </p>
      </div>
    </div>
  );
}
