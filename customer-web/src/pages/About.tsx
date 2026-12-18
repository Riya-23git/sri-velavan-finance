import { Link } from 'react-router-dom';
import { ArrowRight, Eye, FileCheck2, HeartHandshake, ShieldCheck, Target, Zap } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { PageLoader, Reveal } from '../components/ui';
import { ARROW_MAROON, BG_CREAM, BG_MAROON, CARD, CTA, CTA_GOLD, GOLD_LINE, HOVER_FILL, LuxHeading, LuxHero, SHINE, TiltCard } from '../components/ui/lux';

/** Icons for the value cards, in order */
const VALUE_ICONS = [FileCheck2, Zap, ShieldCheck, HeartHandshake];

export default function About() {
  const { site } = useSite();
  const a = site?.content.about;
  if (!a) return <PageLoader />;
  return (
    <>
      <LuxHero title="About Us" subtitle={a.intro} />

      {/* Story */}
      <section className={`${BG_CREAM} py-16 sm:py-24`}>
        <div className="container-x">
          <LuxHeading title={a.title} />
          <div className="mx-auto mt-10 grid max-w-5xl items-center gap-8 sm:mt-12 lg:grid-cols-[0.8fr_1fr] lg:gap-12">
            <div className={`${CARD} mx-auto w-full max-w-[420px] p-3`}>
              {/* a photo uploaded in Admin takes priority */}
              <img src={a.imageUrl || '/services/gold-bridal.webp'} alt={a.imageUrl ? 'Sri Velavan Finance' : 'Gold jewellery'} loading="lazy" decoding="async" className="aspect-square w-full rounded-2xl object-cover object-[50%_65%]" />
            </div>
            <div>
              <p className="whitespace-pre-line text-center text-base leading-relaxed text-brand-ink/75 sm:text-lg lg:text-left">{a.story}</p>
              {a.stats.length > 0 && (
                <dl className="mt-7 grid grid-cols-2 gap-3 sm:gap-4">
                  {a.stats.map((s) => (
                    <div key={s.label} className="flex flex-col-reverse rounded-2xl bg-white px-3 py-4 text-center shadow-[0_14px_30px_-22px_rgba(122,6,16,.6)] ring-1 ring-[#E9C46A]/70">
                      <dt className="mt-1 text-xs font-semibold text-brand-ink/65 sm:text-sm">{s.label}</dt>
                      <dd className="font-display text-2xl font-extrabold text-[#AB261D] sm:text-3xl">{s.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Mission & vision */}
      <section className={`relative overflow-hidden ${BG_MAROON} py-16 sm:py-20`}>
        <span aria-hidden className={`${GOLD_LINE} top-0`} />
        <span aria-hidden className={`${GOLD_LINE} bottom-0`} />
        <span aria-hidden className="pointer-events-none absolute left-1/2 top-0 h-72 w-[60rem] -translate-x-1/2 rounded-full bg-[#F5C451]/15 blur-3xl" />
        <div className="container-x relative"><div className="mx-auto grid max-w-5xl gap-5 md:grid-cols-2 md:gap-6">
          {[{ I: Target, t: 'Our mission', d: a.mission }, { I: Eye, t: 'Our vision', d: a.vision }].map(({ I, t, d }) => (
            <div key={t} className="flex items-start gap-4 rounded-[18px] border-[3px] border-[#FFD772] bg-white p-5 shadow-[0_0_0_4px_rgba(255,215,114,.22),0_20px_40px_-22px_rgba(0,0,0,.6)] sm:p-6">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gradient-to-b from-[#F7CD5E] to-[#D99A1E] text-[#5E050C]"><I className="h-5 w-5" /></span>
              <div><h2 className="text-lg font-extrabold text-[#9E0A14] sm:text-xl">{t}</h2><p className="mt-1.5 text-sm leading-relaxed text-brand-ink/75 sm:text-base">{d}</p></div>
            </div>
          ))}
        </div></div>
      </section>

      {/* Values */}
      <section className={`${BG_CREAM} overflow-hidden py-16 sm:py-24`}>
        <div className="container-x">
          <LuxHeading title="Our values" />
          <div className="mx-auto mt-12 grid max-w-3xl gap-x-8 gap-y-10 sm:mt-14 sm:grid-cols-2 sm:gap-y-12 xl:max-w-none xl:grid-cols-4">
            {a.values.map((v, i) => (
              <Reveal key={v.title} delay={i * 0.05} className="grid"><TiltCard index={i} icon={VALUE_ICONS[i % VALUE_ICONS.length]} label="Value" title={v.title} text={v.text} /></Reveal>
            ))}
          </div>
          <div className="mt-14 flex justify-center">
            <Link to="/branches" className={`${CTA} ${CTA_GOLD}`}>
              <span aria-hidden className={HOVER_FILL + ' from-[#B3121E] to-[#5E050C]'} />
              <span aria-hidden className={SHINE} />
              <span className="relative">Visit a branch</span>
              <span className={ARROW_MAROON}><ArrowRight className="h-4 w-4" /></span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
