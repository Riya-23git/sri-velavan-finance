import { useState, type CSSProperties } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { AutoCalculator } from '../components/calculators/AutoCalculator';
import { VEHICLE_ART } from '../components/illustrations';
import { Alert, PageLoader, Reveal } from '../components/ui';
import { ARROW_GOLD, ARROW_MAROON, CTA, CTA_GOLD, CTA_RED, EYEBROW, HOVER_FILL, LuxHeading, SHINE } from '../components/ui/lux';
import { useAutoCategories } from '../lib/useProducts';
import { inr } from '../lib/format';
import type { AutoCategory } from '../lib/types';

/** Default photo for each vehicle category (background removed); a photo uploaded in Admin (imageUrl) takes priority, and the drawing is the last fallback */
const VEHICLE_PHOTO: Partial<Record<AutoCategory['category'], string>> = {
  TWO_WHEELER: '/services/vehicles/two-wheeler.webp',
  FOUR_WHEELER: '/services/vehicles/four-wheeler.webp',
  HEAVY_VEHICLE: '/services/vehicles/heavy-vehicle.webp',
};

/** Fades the photo's edges so it melts into the hero: a short fade at the top (into the yellow band), longer at the sides and bottom (into the maroon) */
const EDGE_FADE = 'linear-gradient(to right, transparent, #000 9%, #000 91%, transparent), linear-gradient(to bottom, transparent, #000 12%, #000 78%, transparent)';
const BLEND_EDGES: CSSProperties = { maskImage: EDGE_FADE, maskComposite: 'intersect', WebkitMaskImage: EDGE_FADE, WebkitMaskComposite: 'source-in' };
/** Fine diamond weave on the maroon, like the reference swatch */
const WEAVE: CSSProperties = {
  backgroundImage: 'repeating-linear-gradient(45deg, rgba(0,0,0,.16) 0 1px, transparent 1px 11px), repeating-linear-gradient(-45deg, rgba(0,0,0,.16) 0 1px, transparent 1px 11px), repeating-linear-gradient(45deg, rgba(255,255,255,.035) 0 1px, transparent 1px 5.5px)',
};

/** Auto Finance hero: yellow brush band on top (with smoky red streaks), maroon weave below, and the vehicle photo sitting where the two colours meet */
function AutoHero() {
  return (
    <section className="relative isolate overflow-hidden bg-[#860D12] text-white">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-20" style={WEAVE} />
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-20 bg-[radial-gradient(ellipse_at_30%_80%,rgba(176,24,30,.45),transparent_60%),radial-gradient(ellipse_at_100%_100%,rgba(40,0,4,.55),transparent_55%)]" />
      <div className="container-x grid gap-1 pb-12 pt-6 sm:gap-4 sm:pb-20 lg:grid-cols-[1fr_1.05fr] lg:gap-10 lg:pb-16 lg:pt-10">
        {/* Photo + the yellow band, which is tied to the photo so the colours always meet at the right height */}
        <div className="relative lg:order-last lg:self-start">
          <div aria-hidden className="pointer-events-none absolute bottom-[71%] left-1/2 -z-10 flex h-[1400px] w-[260vw] -translate-x-1/2 flex-col">
            <div className="flex-1 bg-gradient-to-b from-[#FFD23F] via-[#FDC22B] to-[#FFB400]" />
            {/* torn bottom edge, with smoky red streaks rising into the yellow */}
            <svg viewBox="0 0 2000 120" preserveAspectRatio="none" className="-mt-px h-11 w-full sm:h-14">
              <defs><filter id="afSmoke" x="-10%" y="-80%" width="120%" height="260%"><feGaussianBlur stdDeviation="4" /></filter></defs>
              <path fill="#FFB400" d="M0,0 H2000 V60 L1955,82 L1902,54 L1846,100 L1790,66 L1722,112 L1660,70 L1590,116 L1522,74 L1452,108 L1380,62 L1312,96 L1240,56 L1170,90 L1100,50 L1030,84 L962,46 L890,78 L820,40 L748,74 L676,34 L604,68 L532,30 L462,64 L392,26 L322,58 L252,22 L182,54 L112,18 L48,44 L0,20 Z" />
              <g filter="url(#afSmoke)" fill="#96210E">
                <path opacity=".5" d="M700,70 C790,40 880,46 960,30 C1020,20 1080,28 1130,44 C1070,52 1010,62 960,74 C880,90 790,92 700,70 Z" />
                <path opacity=".42" d="M1250,84 C1330,56 1410,60 1480,44 C1540,34 1600,42 1650,60 C1590,66 1530,78 1480,90 C1400,104 1320,104 1250,84 Z" />
                <path opacity=".32" d="M300,50 C360,30 430,32 490,22 C540,16 590,20 630,30 C580,38 540,46 500,54 C430,66 360,66 300,50 Z" />
              </g>
            </svg>
          </div>
          <img src="/services/auto-cars.png" alt="Pick-up truck, sedan and SUV – vehicles we finance" width={658} height={286} decoding="async" draggable={false}
            className="relative mx-auto w-full max-w-[680px] select-none" style={BLEND_EDGES} />
        </div>
        {/* Text sits on the maroon, just under the band, level with the cars */}
        <div className="relative z-10 lg:self-start lg:pt-24">
          <h1 className="text-4xl font-extrabold leading-[1.05] sm:text-5xl lg:text-6xl">Auto Finance</h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/85">Two-wheelers, cars and heavy commercial vehicles – financed with clear EMIs, flexible tenure and a team that knows your town.</p>
          <a href="#calculator" className={`${CTA} ${CTA_GOLD} mt-8`}>
            <span aria-hidden className={HOVER_FILL + ' from-[#B3121E] to-[#5E050C]'} />
            <span aria-hidden className={SHINE} />
            <span className="relative">Calculate my EMI</span>
            <span className={ARROW_MAROON}><ArrowRight className="h-4 w-4" /></span>
          </a>
        </div>
      </div>
    </section>
  );
}

export default function AutoFinance() {
  const { data, error } = useAutoCategories();
  const [selected, setSelected] = useState<AutoCategory['category'] | undefined>();
  const pick = (c: AutoCategory['category']) => { setSelected(c); document.getElementById('calculator')?.scrollIntoView({ behavior: 'smooth' }); };
  return (
    <>
      <AutoHero />
      <section className="bg-gradient-to-b from-brand-sand via-[#FFFBF2] to-brand-blush py-16 sm:py-24">
        <div className="container-x">
          {error && <Alert>{error}</Alert>}
          {!data && !error && <PageLoader />}
          <div className="mx-auto grid max-w-[460px] gap-6 lg:max-w-none lg:grid-cols-3">
            {data?.map((c, i) => {
              const Art = VEHICLE_ART[c.category];
              return (
                <Reveal key={c.category} delay={i * 0.06}>
                  <article className="group relative flex h-full flex-col overflow-hidden rounded-4xl bg-gradient-to-br from-[#FFFCF5] via-[#FFF6E6] to-[#FBEAD0] shadow-[0_24px_50px_-30px_rgba(122,6,16,.45)] ring-1 ring-[#E9C46A]/80 transition duration-500 hover:-translate-y-1 hover:shadow-[0_30px_60px_-30px_rgba(122,6,16,.55)]">
                    <span aria-hidden className="pointer-events-none absolute inset-2 z-10 rounded-[1.6rem] ring-1 ring-inset ring-[#E9C46A]/40" />
                    <div className={`relative flex h-48 items-center justify-center border-b border-[#E9C46A]/50 p-5 sm:h-56 sm:p-6 lg:h-52 xl:h-56 ${i === 1 ? 'bg-[radial-gradient(ellipse_at_50%_75%,#FFFFFF,#FFF1CC)]' : 'bg-[radial-gradient(ellipse_at_50%_75%,#FFFFFF,#FDE6E3)]'}`}>
                      {c.imageUrl ? <img src={c.imageUrl} alt={c.displayName} className="h-full w-full rounded-2xl object-cover" loading="lazy" />
                        : VEHICLE_PHOTO[c.category] ? <img src={VEHICLE_PHOTO[c.category]} alt={c.displayName} className="h-full w-full select-none object-contain transition-transform duration-500 group-hover:scale-105" loading="lazy" decoding="async" draggable={false} />
                        : <Art className="h-full w-full" />}
                    </div>
                    <div className="relative flex flex-1 flex-col p-6 sm:p-7">
                      <span className={EYEBROW + ' self-start bg-[#9E0A14]/[0.08] text-[#9E0A14] ring-[#9E0A14]/20'}>Vehicle loan</span>
                      <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#9E0A14]">{c.displayName}</h2>
                      {c.tagline && <p className="mt-1 font-semibold text-[#B07A12]">{c.tagline}</p>}
                      <p className="mt-3 text-sm leading-relaxed text-brand-ink/70">{c.description}</p>
                      <dl className="mt-5 grid grid-cols-2 gap-3 rounded-2xl bg-white/80 p-4 text-sm ring-1 ring-[#E9C46A]/50">
                        <div><dt className="text-xs font-semibold uppercase tracking-wide text-[#9A6A0C]">Processing fee</dt><dd className="mt-0.5 font-bold text-brand-ink">{c.processingFeeType === 'PERCENT' ? `${c.processingFeeValue}% of loan` : inr(c.processingFeeValue)}</dd></div>
                        <div><dt className="text-xs font-semibold uppercase tracking-wide text-[#9A6A0C]">Tenure</dt><dd className="mt-0.5 font-bold text-brand-ink">{c.minTenureMonths}–{c.maxTenureMonths} months</dd></div>
                        <div><dt className="text-xs font-semibold uppercase tracking-wide text-[#9A6A0C]">Loan amount</dt><dd className="mt-0.5 font-bold text-brand-ink">{inr(c.minLoanAmount)} – {inr(c.maxLoanAmount)}</dd></div>
                        <div><dt className="text-xs font-semibold uppercase tracking-wide text-[#9A6A0C]">Finance up to</dt><dd className="mt-0.5 font-bold text-brand-ink">{c.maxFinancePercent}% of price</dd></div>
                      </dl>
                      <ul className="mt-5 flex-1 space-y-2.5">
                        {c.features.map((f) => <li key={f} className="flex items-start gap-2.5 text-sm font-medium text-brand-ink"><span className="mt-px grid h-5 w-5 shrink-0 place-items-center rounded-md bg-gradient-to-b from-[#FFE9A8] to-[#E3AE3A] text-[#7A0610]"><Check className="h-3.5 w-3.5" strokeWidth={3} /></span>{f}</li>)}
                      </ul>
                      <button type="button" onClick={() => pick(c.category)} className={`${CTA} ${CTA_RED} mt-6 w-full justify-between`}>
                        <span aria-hidden className={SHINE} />
                        <span className="relative">Calculate EMI</span>
                        <span className={ARROW_GOLD}><ArrowRight className="h-4 w-4" /></span>
                      </button>
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>
      <section id="calculator" className="relative scroll-mt-24 overflow-hidden bg-gradient-to-b from-brand-blush via-[#FFF8EE] to-brand-sand py-16 sm:py-24">
        <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#FFE9A8] via-[#E3AE3A] to-[#FFE9A8]" />
        <div className="container-x">
          <LuxHeading oneLine="always" title="Auto loan calculator" subtitle="Enter amount and months to see your EMI" />
          <div className="mt-10">{data && <AutoCalculator categories={data} initial={selected} />}</div>
        </div>
      </section>
    </>
  );
}
