import { useState, type CSSProperties } from 'react';
import { ArrowRight, Check, ShieldCheck, Clock, Scale } from 'lucide-react';
import { GoldCalculator } from '../components/calculators/GoldCalculator';
import { Alert, PageLoader, Reveal } from '../components/ui';
import { ARROW_GOLD, ARROW_MAROON, CARD, CHIP, CTA, CTA_GOLD, CTA_RED, EYEBROW, GOLD_LINE, HOVER_FILL, LuxHeading, SHINE } from '../components/ui/lux';
import { useGoldTypes } from '../lib/useProducts';
import { dateTime, inr, inr2 } from '../lib/format';
import type { GoldType } from '../lib/types';

/** Default photo for each loan type; a photo uploaded in Admin (imageUrl) takes priority */
const LOAN_PHOTO: Record<GoldType['metal'], { src: string; alt: string; position: string }> = {
  GOLD_22K: { src: '/services/gold-bangles.webp', alt: 'Gold bangles', position: 'object-[50%_35%]' },
  SILVER: { src: '/services/silver-bracelet.webp', alt: 'Silver bracelet', position: 'object-right' },
};

/** Fades the photo's edges into the hero. On large screens --top is 0: the lamps hang from the hero's top edge. */
const EDGE_FADE = 'linear-gradient(to right, transparent, rgba(0,0,0,.35) 9%, #000 22%, #000 86%, transparent), linear-gradient(to bottom, transparent, #000 var(--top), #000 90%, transparent)';
const BLEND_EDGES: CSSProperties = { maskImage: EDGE_FADE, maskComposite: 'intersect', WebkitMaskImage: EDGE_FADE, WebkitMaskComposite: 'source-in' };

/** Gold & Silver hero: the jewellery photo on a background painted in the photo's own reds, so no edge shows. Same height as the Auto Finance hero on large screens. */
function GoldHero({ gold, silver }: { gold?: GoldType; silver?: GoldType }) {
  return (
    <section className="relative isolate overflow-hidden bg-[#7A0A07] bg-gradient-to-b from-[#6E0F07] via-[#78090A] to-[#9B1D19] text-white">
      <div className="container-x grid pb-8 lg:min-h-[448px] lg:grid-cols-[1.15fr_1fr] lg:gap-8 lg:pb-0 xl:min-h-[419px]">
        {/* lg:h-0 – the photo never makes the hero taller than its text */}
        <div className="lg:order-last lg:h-0">
        <div className="relative mx-auto w-full max-w-[340px] lg:-mt-3 lg:max-w-[396px] xl:max-w-[372px]">
          {/* the photo is brighter on its right side: carry that glow on past the edge */}
          <div aria-hidden className="pointer-events-none absolute -left-[22%] top-[22%] -z-10 h-[105%] w-[190%] bg-[radial-gradient(closest-side,rgba(226,28,24,.85),rgba(200,20,20,.4)_55%,transparent)]" />
          <img src="/services/gold-bridal.webp" alt="Gold necklace, bangles, earrings and ring" width={496} height={628} decoding="async" draggable={false}
            className="aspect-[496/385] w-full select-none object-cover object-[50%_73%] [--top:14%] lg:aspect-auto lg:[--top:0%]" style={BLEND_EDGES} />
        </div>
        </div>
        <div className="relative z-10 lg:self-center lg:py-6">
          <h1 className="gold-text text-4xl font-extrabold leading-[1.05] sm:text-5xl xl:text-6xl">Gold & Silver Loans</h1>
          <p className="mt-3 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg lg:mt-4">Turn your jewellery into instant funds at today's published rate. Transparent valuation, secure vaults, cash in about 30 minutes.</p>
          <div className="mt-4 grid max-w-lg grid-cols-2 gap-3 lg:mt-5">
            {[gold, silver].filter(Boolean).map((g) => (
              <div key={g!.metal} className="glass rounded-2xl p-3 sm:px-4">
                <p className="text-sm text-white/80">{g!.metal === 'GOLD_22K' ? "Today's Gold Rate (22K)" : "Today's Silver Rate"}</p>
                <p className="whitespace-nowrap font-display text-base font-extrabold text-brand-yellow min-[360px]:text-lg sm:text-2xl">{g!.currentRate ? inr2(g!.currentRate.ratePerGram) : '—'}<span className="text-xs text-white/70 sm:text-sm"> /g</span></p>
                {g!.currentRate && <p className="mt-1 text-xs text-white/75">Updated {dateTime(g!.currentRate.effectiveAt)}</p>}
              </div>
            ))}
          </div>
          <a href="#calculator" className={`${CTA} ${CTA_GOLD} mt-5`}>
            <span aria-hidden className={HOVER_FILL + ' from-[#B3121E] to-[#5E050C]'} />
            <span aria-hidden className={SHINE} />
            <span className="relative">Check my eligibility</span>
            <span className={ARROW_MAROON}><ArrowRight className="h-4 w-4" /></span>
          </a>
        </div>
      </div>
    </section>
  );
}

export default function GoldLoan() {
  const { data, error } = useGoldTypes();
  const [sel, setSel] = useState<GoldType['metal'] | undefined>();
  const gold = data?.find((d) => d.metal === 'GOLD_22K'); const silver = data?.find((d) => d.metal === 'SILVER');
  return (
    <>
      <GoldHero gold={gold} silver={silver} />

      <section className="bg-gradient-to-b from-brand-sand via-[#FFFBF2] to-brand-blush py-16 sm:py-24">
        <div className="container-x">
          {error && <Alert>{error}</Alert>}
          {!data && !error && <PageLoader />}
          <div className="mx-auto grid max-w-[460px] gap-6 md:max-w-none md:grid-cols-2">
            {data?.map((g, i) => (
              <Reveal key={g.metal} delay={i * 0.06}>
                <article className="group relative flex h-full flex-col overflow-hidden rounded-4xl bg-gradient-to-br from-[#FFFCF5] via-[#FFF6E6] to-[#FBEAD0] shadow-[0_24px_50px_-30px_rgba(122,6,16,.45)] ring-1 ring-[#E9C46A]/80 transition duration-500 hover:-translate-y-1 hover:shadow-[0_30px_60px_-30px_rgba(122,6,16,.55)]">
                  <span aria-hidden className="pointer-events-none absolute inset-2 z-10 rounded-[1.6rem] ring-1 ring-inset ring-[#E9C46A]/40" />
                  <div className={`relative flex h-44 items-center justify-center border-b border-[#E9C46A]/50 p-4 sm:h-48 md:h-44 lg:h-52 ${g.metal === 'GOLD_22K' ? 'bg-[radial-gradient(ellipse_at_50%_75%,#FFFFFF,#FFF1CC)]' : 'bg-[radial-gradient(ellipse_at_50%_75%,#FFFFFF,#FDE6E3)]'}`}>
                    <div className="aspect-[8/5] h-full max-w-full overflow-hidden rounded-2xl shadow-[0_16px_30px_-18px_rgba(122,6,16,.6)] ring-2 ring-[#E9C46A]">
                      <img src={g.imageUrl ?? LOAN_PHOTO[g.metal].src} alt={g.imageUrl ? g.displayName : LOAN_PHOTO[g.metal].alt} loading="lazy" decoding="async" draggable={false}
                        className={`h-full w-full select-none object-cover transition-transform duration-500 group-hover:scale-105 ${g.imageUrl ? '' : LOAN_PHOTO[g.metal].position}`} />
                    </div>
                  </div>
                  <div className="relative flex flex-1 flex-col p-5 sm:p-6 lg:px-7">
                    <div className="flex flex-col items-start gap-2.5 lg:flex-row-reverse lg:items-center lg:justify-between">
                      <span className={EYEBROW + ' shrink-0 bg-[#9E0A14]/[0.08] text-[#9E0A14] ring-[#9E0A14]/20'}>Jewellery loan</span>
                      <h2 className="text-2xl font-extrabold tracking-tight text-[#9E0A14]">{g.displayName}</h2>
                    </div>
                    {/* same number of lines reserved in both cards, so the boxes below line up */}
                    <p className="mt-2 text-sm leading-relaxed text-brand-ink/70 md:min-h-[69px] lg:min-h-[46px]">{g.description}</p>
                    <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-2.5 rounded-2xl bg-white/80 p-3.5 text-sm lg:grid-cols-2 lg:px-4 ring-1 ring-[#E9C46A]/50">
                      <div><dt className="text-[11px] font-semibold uppercase tracking-wide lg:text-xs text-[#9A6A0C]">Eligibility</dt><dd className="mt-0.5 font-bold text-brand-ink">{g.ltvPercent}% of value</dd></div>
                      <div><dt className="text-[11px] font-semibold uppercase tracking-wide lg:text-xs text-[#9A6A0C]">Interest</dt><dd className="mt-0.5 font-bold text-brand-ink">{g.interestRateMonthly != null ? `${g.interestRateMonthly}% / month` : 'Ask branch'}</dd></div>
                      <div><dt className="text-[11px] font-semibold uppercase tracking-wide lg:text-xs text-[#9A6A0C]">Loan amount</dt><dd className="mt-0.5 font-bold text-brand-ink min-[360px]:whitespace-nowrap">{inr(g.minLoanAmount)} – {inr(g.maxLoanAmount)}</dd></div>
                      <div><dt className="text-[11px] font-semibold uppercase tracking-wide lg:text-xs text-[#9A6A0C]">Processing fee</dt><dd className="mt-0.5 font-bold text-brand-ink">{g.processingFeeType === 'PERCENT' ? `${g.processingFeeValue}% of loan` : inr(g.processingFeeValue)}</dd></div>
                    </dl>
                    <ul className="mt-4 grid flex-1 content-start gap-x-3 gap-y-2 lg:grid-cols-2">
                      {g.features.map((f) => <li key={f} className="flex items-start gap-2.5 text-sm font-medium text-brand-ink"><span className="mt-px grid h-5 w-5 shrink-0 place-items-center rounded-md bg-gradient-to-b from-[#FFE9A8] to-[#E3AE3A] text-[#7A0610]"><Check className="h-3.5 w-3.5" strokeWidth={3} /></span>{f}</li>)}
                    </ul>
                    <button type="button" onClick={() => { setSel(g.metal); document.getElementById('calculator')?.scrollIntoView({ behavior: 'smooth' }); }} className={`${CTA} ${CTA_RED} mt-5 w-full max-w-[334px] justify-between self-center`}>
                      <span aria-hidden className={SHINE} />
                      <span className="relative">Check eligibility</span>
                      <span className={ARROW_GOLD}><ArrowRight className="h-4 w-4" /></span>
                    </button>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>

          <div className="mx-auto mt-10 grid max-w-[460px] gap-4 md:max-w-none md:grid-cols-3 md:gap-6">
            {[
              { I: Scale, t: 'Valued in front of you', d: 'Purity and net weight are measured at the counter, with the full calculation shown.' },
              { I: ShieldCheck, t: 'Safe & insured', d: 'Ornaments are sealed, recorded and stored in high-security vaults.' },
              { I: Clock, t: 'Quick disbursal', d: 'Most gold loans are completed in about 30 minutes with basic KYC.' },
            ].map(({ I, t, d }) => (
              <div key={t} className={`${CARD} flex items-start gap-4 p-5`}><span className={CHIP}><I className="h-5 w-5" /></span><div><h3 className="font-extrabold text-[#9E0A14]">{t}</h3><p className="mt-1 text-sm leading-relaxed text-brand-ink/70">{d}</p></div></div>
            ))}
          </div>
        </div>
      </section>

      <section id="calculator" className="relative scroll-mt-24 overflow-hidden bg-gradient-to-b from-brand-blush via-[#FFF8EE] to-brand-sand py-16 sm:py-24">
        <span aria-hidden className={`${GOLD_LINE} top-0`} />
        <div className="container-x">
          <LuxHeading oneLine title="Gold loan calculator" subtitle="Enter the weight of your ornaments to estimate how much you can borrow today." />
          <div className="mt-10">{data && <GoldCalculator loanTypes={data} initial={sel} />}</div>
        </div>
      </section>
    </>
  );
}
