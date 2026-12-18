import { Link } from 'react-router-dom';
import { motion, MotionConfig } from 'framer-motion';
import { Zap, ShieldCheck, Percent, MapPin, CalendarClock, Headset, Bike, Car, Truck, Gem, Coins, Phone, MessageCircle, Send, Check, ArrowRight, BadgePercent, Navigation, Calculator, FileSearch, Banknote } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { Reveal } from '../components/ui';
import { RateStrip } from '../components/home/RateStrip';
import { useBranches } from '../components/calculators/EnquiryForm';
import { HeroSlider } from '../components/home/HeroSlider';
import { CHIP, CTA, EYEBROW, HOVER_FILL, LuxHeading, SHINE, TiltCard } from '../components/ui/lux';

const ICONS: Record<string, typeof Zap> = { zap: Zap, shield: ShieldCheck, percent: Percent, 'map-pin': MapPin, calendar: CalendarClock, headset: Headset };

function Services() {
  const { site } = useSite();
  const s = site?.content.services;
  const autoOn = site?.services.auto.filter((a) => a.enabled) ?? [];
  const goldOn = site?.services.gold.filter((a) => a.enabled) ?? [];
  const autoIcon = { TWO_WHEELER: Bike, FOUR_WHEELER: Car, HEAVY_VEHICLE: Truck } as Record<string, typeof Bike>;
  return (
    <section className="py-20 sm:py-28" id="services">
      <div className="container-x">
        <LuxHeading oneLine title="Our finance services" subtitle="Two things we do well – getting you on the road, and unlocking the value of your gold." />
        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          {/* Auto Finance – ivory card, maroon + gold accents */}
          <Reveal>
            <article className="group relative mx-auto h-full w-full max-w-[340px] overflow-hidden rounded-4xl bg-gradient-to-br sm:max-w-none from-[#FFFCF5] via-[#FFF6E6] to-[#FBEAD0] p-6 shadow-[0_24px_50px_-30px_rgba(122,6,16,.45)] ring-1 ring-[#E9C46A]/80 transition duration-500 hover:-translate-y-1 hover:shadow-[0_30px_60px_-30px_rgba(122,6,16,.55)] sm:p-10">
              <span className="pointer-events-none absolute inset-2 rounded-[1.6rem] ring-1 ring-inset ring-[#E9C46A]/40" aria-hidden />
              <span className="pointer-events-none absolute -bottom-24 -right-16 h-72 w-72 rounded-full bg-[#F5C451]/30 blur-3xl" aria-hidden />
              <div className="relative z-10 sm:max-w-[56%]">
                <span className={EYEBROW + ' bg-[#9E0A14]/[0.08] text-[#9E0A14] ring-[#9E0A14]/20'}>Vehicle loans</span>
                <h3 className="mt-3 text-2xl font-extrabold tracking-tight text-[#9E0A14] sm:text-3xl">{s?.autoTitle ?? 'Auto Finance'}</h3>
                <p className="mt-3 text-sm text-brand-ink/70 sm:text-base">{s?.autoText}</p>
                <ul className="mt-5 space-y-2.5 text-sm sm:mt-6 sm:space-y-3 sm:text-base">
                  {autoOn.map((a) => { const I = autoIcon[a.category] ?? Car; return (
                    <li key={a.category} className="flex items-center gap-3 font-semibold text-brand-ink"><span className={CHIP}><I className="h-[18px] w-[18px]" /></span>{a.displayName}</li>
                  ); })}
                </ul>
                <Link to="/auto-finance" className={`${CTA} mt-6 bg-gradient-to-b from-[#D0141E] sm:mt-8 via-[#A90B16] to-[#7A0610] text-white ring-1 ring-[#F5C451]/80 shadow-[0_14px_28px_-14px_rgba(122,6,16,.9)]`}>
                  <span className={SHINE} aria-hidden />
                  <span className="relative">View auto finance</span>
                  <span className="relative grid h-9 w-9 place-items-center rounded-full bg-gradient-to-b from-[#FFE9A8] to-[#E7AE36] text-[#7A0610] transition-transform duration-300 group-hover/cta:translate-x-0.5"><ArrowRight className="h-4 w-4" /></span>
                </Link>
              </div>
              {/* Car photo (public/services/auto-car.png, background made transparent): under the button on phones, bottom-right from sm up */}
              <img src="/services/auto-car.png" alt="" width={720} height={387} loading="lazy" decoding="async" draggable={false}
                className="pointer-events-none relative -mb-2 ml-auto mt-6 block w-[80%] select-none drop-shadow-[0_18px_22px_rgba(122,13,18,.25)] transition duration-700 group-hover:-translate-x-3 sm:absolute sm:bottom-8 sm:right-6 sm:mb-0 sm:mt-0 sm:w-[44%] lg:w-[34%] xl:w-[44%]" />
            </article>
          </Reveal>
          {/* Gold Loan – deep maroon-black card, gold accents */}
          <Reveal delay={0.08}>
            <article className="group relative mx-auto h-full w-full max-w-[340px] overflow-hidden rounded-4xl bg-gradient-to-br sm:max-w-none from-[#3B0A0F] via-[#220609] to-[#110405] p-6 text-white shadow-[0_24px_50px_-26px_rgba(17,4,5,.9)] ring-1 ring-[#E9C46A]/80 transition duration-500 hover:-translate-y-1 sm:p-10">
              <span className="pointer-events-none absolute inset-2 rounded-[1.6rem] ring-1 ring-inset ring-[#F5C451]/30" aria-hidden />
              <span className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[#F5C451]/25 blur-3xl" aria-hidden />
              <div className="relative z-10 sm:max-w-[56%]">
                <span className={EYEBROW + ' bg-[#F5C451]/15 text-[#FFD772] ring-[#F5C451]/40'}>Jewel loans</span>
                <h3 className="gold-text mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">{s?.goldTitle ?? 'Gold Loan Finance'}</h3>
                <p className="mt-3 text-sm text-white/75 sm:text-base">{s?.goldText}</p>
                <ul className="mt-5 space-y-2.5 text-sm sm:mt-6 sm:space-y-3 sm:text-base">
                  {goldOn.map((g) => { const I = g.metal === 'SILVER' ? Coins : Gem; return (
                    <li key={g.metal} className="flex items-center gap-3 font-semibold"><span className={CHIP}><I className="h-[18px] w-[18px]" /></span>{g.displayName}</li>
                  ); })}
                  <li className="flex items-center gap-3 font-semibold"><span className={CHIP}><Check className="h-[18px] w-[18px]" /></span>Published daily rates</li>
                </ul>
                <Link to="/gold-loan" className={`${CTA} mt-6 bg-gradient-to-b from-[#FFE9A8] via-[#F7CD62] sm:mt-8 to-[#E7AE36] text-[#4A070B] ring-1 ring-[#FBE3A0] shadow-[0_14px_28px_-14px_rgba(0,0,0,.8)]`}>
                  <span className={SHINE} aria-hidden />
                  <span className="relative">View gold loan</span>
                  <span className="relative grid h-9 w-9 place-items-center rounded-full bg-gradient-to-b from-[#C8111C] to-[#7A0610] text-[#FFD772] transition-transform duration-300 group-hover/cta:translate-x-0.5"><ArrowRight className="h-4 w-4" /></span>
                </Link>
              </div>
              {/* Gold jewellery photo (public/services/gold-jewellery.jpg): fine gold frame. Under the button on phones, bottom-right from sm up. */}
              <img src="/services/gold-jewellery.jpg" alt="" width={604} height={576} loading="lazy" decoding="async" draggable={false}
                className="pointer-events-none relative mx-auto mt-6 block w-[92%] max-w-[380px] select-none rounded-[24px] shadow-[0_22px_44px_-18px_rgba(0,0,0,.9)] ring-1 ring-[#F5C451]/60 transition duration-700 group-hover:-translate-y-2 sm:absolute sm:bottom-8 sm:right-8 sm:mt-0 sm:w-[36%] lg:w-[34%] xl:w-[38%]" />
            </article>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function Promos() {
  const { site } = useSite();
  const list = site?.banners.filter((b) => b.placement === 'HOME_PROMO') ?? [];
  if (!list.length) return null;
  return (
    <section className="pb-20" aria-label="Offers">
      <div className="container-x grid gap-5 md:grid-cols-2">
        {list.map((b, i) => {
          const gold = i % 2 === 1;
          const Icon = /gold|jewel/i.test(`${b.title} ${b.ctaLink ?? ''}`) ? Gem : BadgePercent;
          return (
          <Reveal key={b.id} delay={i * 0.05}>
            <div className={`group relative mx-auto flex h-full w-full max-w-[340px] overflow-hidden rounded-[24px] p-5 ring-1 sm:min-h-[200px] sm:max-w-none sm:rounded-[28px] sm:p-9 ${gold
              ? 'bg-gradient-to-br from-[#FFE9A8] via-[#F5C451] to-[#D99A22] text-[#3A0508] shadow-[0_24px_50px_-26px_rgba(185,120,20,.85)] ring-[#B8801E]/50'
              : 'bg-gradient-to-br from-[#C8101C] via-[#9E0A14] to-[#5E050C] text-white shadow-[0_24px_50px_-26px_rgba(122,6,16,.9)] ring-[#F5C451]/70'}`}>
              {b.imageUrl && <img src={b.imageUrl} alt="" className={`absolute inset-0 h-full w-full object-cover ${gold ? 'opacity-20 mix-blend-multiply' : 'opacity-25 mix-blend-luminosity'}`} loading="lazy" />}
              {/* inner fine line + soft glow + big faded icon */}
              <span aria-hidden className={`pointer-events-none absolute inset-[7px] rounded-[22px] ring-1 ${gold ? 'ring-[#7A0610]/20' : 'ring-[#F5C451]/35'}`} />
              <span aria-hidden className={`pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full blur-3xl ${gold ? 'bg-white/50' : 'bg-[#F5C451]/25'}`} />
              <Icon aria-hidden strokeWidth={1.3} className={`pointer-events-none absolute -bottom-5 -right-4 h-28 w-28 rotate-[-12deg] sm:h-40 sm:w-40 transition duration-700 group-hover:rotate-0 group-hover:scale-105 ${gold ? 'text-[#7A0610]/15' : 'text-[#F5C451]/20'}`} />
              <div className="relative flex max-w-md flex-col items-start">
                <span className={`${EYEBROW} ${gold ? 'bg-[#7A0610] text-[#FFE9A8] ring-[#7A0610]' : 'bg-[#F5C451]/15 text-[#FFD772] ring-[#F5C451]/50'}`}>
                  <Icon className="mr-1.5 h-3.5 w-3.5" /> Special offer
                </span>
                <h3 className={`mt-3 text-xl font-extrabold tracking-tight sm:mt-4 sm:text-[28px] ${gold ? 'text-[#5E050C]' : 'text-white'}`}>{b.title}</h3>
                {b.subtitle && <p className={`mt-2 text-sm leading-relaxed sm:text-base ${gold ? 'text-[#4A1A0A]/85' : 'text-white/85'}`}>{b.subtitle}</p>}
                {b.ctaLabel && b.ctaLink && (
                  <Link to={b.ctaLink} className={`${CTA} mt-5 sm:mt-6 ${gold
                    ? 'bg-gradient-to-b from-[#B3121E] to-[#7A0610] text-white shadow-[0_12px_24px_-12px_rgba(122,6,16,.9)] ring-1 ring-[#7A0610]'
                    : 'bg-gradient-to-b from-[#FFE9A8] to-[#E7AE36] text-[#5E050C] shadow-[0_12px_24px_-12px_rgba(0,0,0,.6)] ring-1 ring-[#FFE9A8]'}`}>
                    <span className={SHINE} />
                    <span className="relative">{b.ctaLabel}</span>
                    <span className={`relative grid h-9 w-9 place-items-center rounded-full transition-transform duration-300 group-hover/cta:translate-x-0.5 ${gold ? 'bg-gradient-to-b from-[#FFE9A8] to-[#E7AE36] text-[#7A0610]' : 'bg-gradient-to-b from-[#B3121E] to-[#7A0610] text-[#FFD772]'}`}><ArrowRight className="h-4 w-4" /></span>
                  </Link>
                )}
              </div>
            </div>
          </Reveal>
          );
        })}
      </div>
    </section>
  );
}

function WhyChoose() {
  const { site } = useSite();
  const w = site?.content.whyChoose;
  if (!w) return null;
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-brand-sand via-[#FFFBF2] to-brand-blush py-20 text-brand-ink sm:py-28">
      {/* gold hairlines top/bottom + soft glows */}
      <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#E9C46A] to-transparent" />
      <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#E9C46A]/70 to-transparent" />
      <span aria-hidden className="pointer-events-none absolute -left-40 top-10 h-96 w-96 rounded-full bg-[#D71920]/[0.07] blur-3xl" />
      <span aria-hidden className="pointer-events-none absolute -right-32 bottom-0 h-96 w-96 rounded-full bg-[#F5C451]/20 blur-3xl" />
      <div className="container-x relative">
        {/* Heading row: title centred; the About button sits at the right of the same row on wide screens, under the title on smaller ones (the title is long) */}
        <div className="relative mx-auto max-w-6xl">
          <LuxHeading title={w.title} subtitle={w.subtitle} />
          <div className="mt-6 flex justify-center xl:absolute xl:right-0 xl:top-1 xl:mt-0">
            <Link to="/about" className={`${CTA} bg-gradient-to-b from-[#D71920] to-[#7A0610] text-white shadow-[0_14px_30px_-14px_rgba(122,6,16,.8)] ring-1 ring-[#F5C451]/70 hover:text-[#5E050C] hover:ring-2 hover:ring-[#E3AE3A]`}>
              <span aria-hidden className={HOVER_FILL + ' from-[#FFE9A8] to-[#E7AE36]'} />
              <span className={SHINE} />
              <span className="relative">About Sri Velavan Finance</span>
              <span className="relative grid h-9 w-9 place-items-center rounded-full bg-[#F5C451] text-[#7A0610] transition duration-300 group-hover/cta:translate-x-0.5 group-hover/cta:bg-[#9E0A14] group-hover/cta:text-[#FFD772]"><ArrowRight className="h-4 w-4" /></span>
            </Link>
          </div>
        </div>
        <div className="mx-auto mt-12 grid max-w-5xl gap-x-8 gap-y-10 sm:mt-14 sm:grid-cols-2 sm:gap-y-12 lg:grid-cols-3">
          {w.items.map((it, i) => {
            const I = ICONS[it.icon] ?? ShieldCheck;
            return <TiltCard key={it.title} index={i} icon={I} label="Reason" title={it.title} text={it.text} />;
          })}
        </div>
      </div>
    </section>
  );
}

/** One heading style for every Home section: centred maroon title, maroon underline, subtitle.
 *  `light` = on the red "How it works" background (white title, gold underline, so it stays readable). */
/** Icons for the How-it-works steps, in order: calculate, submit enquiry, verification, get funds */
const STEP_ICONS = [Calculator, Send, FileSearch, Banknote];

function HowItWorks() {
  const { site } = useSite();
  const h = site?.content.howItWorks;
  if (!h) return null;
  const view = { once: true, amount: 0.3 } as const;
  return (
    <MotionConfig reducedMotion="user">
    <section className="relative overflow-hidden bg-gradient-to-br from-[#C8101C] via-[#9E0A14] to-[#6A0710] py-20 sm:py-28">
      <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#FFE9A8] via-[#E3AE3A] to-[#FFE9A8]" />
      <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-[#FFE9A8] via-[#E3AE3A] to-[#FFE9A8]" />
      <motion.span aria-hidden className="pointer-events-none absolute left-1/2 top-0 h-72 w-[60rem] -translate-x-1/2 rounded-full bg-[#F5C451]/15 blur-3xl"
        animate={{ x: ['-58%', '-42%', '-58%'], opacity: [0.7, 1, 0.7] }} transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }} />
      <motion.span aria-hidden className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-[#FFD772]/10 blur-3xl"
        animate={{ y: [0, -30, 0] }} transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }} />
      <div className="container-x relative">
        {/* Heading row: title centred; the calculator button sits at the right of the same row on desktop, under the title on smaller screens */}
        <div className="relative mx-auto max-w-6xl">
          <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={view} transition={{ duration: 0.6, ease: 'easeOut' }}>
            <LuxHeading title={h.title} subtitle={h.subtitle} light />
          </motion.div>
          <motion.div className="mt-6 flex justify-center lg:absolute lg:right-0 lg:top-1 lg:mt-0" initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={view} transition={{ duration: 0.5, delay: 0.3 }}>
            <Link to="/calculator" className={`${CTA} bg-gradient-to-b from-[#FFE9A8] to-[#E7AE36] text-[#5E050C] shadow-[0_14px_30px_-14px_rgba(0,0,0,.6)] ring-1 ring-[#FFE9A8] hover:text-[#FFD772] hover:ring-2 hover:ring-[#FFD772]`}>
              <span aria-hidden className={HOVER_FILL + ' from-[#9E0A14] to-[#5E050C]'} />
              <span className={SHINE} />
              <span className="relative">Open loan calculator</span>
              <span className="relative grid h-9 w-9 place-items-center rounded-full bg-[#9E0A14] text-[#FFD772] transition duration-300 group-hover/cta:translate-x-0.5 group-hover/cta:bg-[#FFD772] group-hover/cta:text-[#7A0610]">
                <motion.span className="grid place-items-center" animate={{ x: [0, 3, 0] }} transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}><ArrowRight className="h-4 w-4" /></motion.span>
              </span>
            </Link>
          </motion.div>
        </div>
        {/* Step cards: text on the left, a coloured curved panel on the right with the step icon in a white circle */}
        <ol className="mx-auto mt-12 grid max-w-6xl gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {h.steps.map((s, i) => {
            const Icon = STEP_ICONS[i % STEP_ICONS.length];
            return (
              <motion.li key={s.title} initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={view}
                transition={{ duration: 0.55, delay: 0.15 + i * 0.12, ease: [0.22, 1, 0.36, 1] }} className="mx-auto h-full w-full max-w-[340px] sm:max-w-none">
                <div className="group relative flex h-full min-h-[110px] items-center sm:min-h-[130px] overflow-hidden rounded-[18px] border-[3px] border-[#FFD772] bg-white shadow-[0_0_0_4px_rgba(255,215,114,.22),0_0_22px_rgba(255,215,114,.45),0_20px_40px_-22px_rgba(0,0,0,.6)] transition duration-300 hover:-translate-y-1 hover:border-[#FFE9A8] hover:shadow-[0_0_0_5px_rgba(255,233,168,.35),0_0_30px_rgba(255,215,114,.65),0_28px_50px_-22px_rgba(0,0,0,.65)]">
                  {/* curved colour panel on the right: part of a big circle */}
                  <span aria-hidden className={`pointer-events-none absolute -right-[200px] top-1/2 h-[290px] w-[290px] -translate-y-1/2 rounded-full bg-gradient-to-b transition-transform duration-500 group-hover:-translate-x-2 from-[#F7CD5E] to-[#D99A1E]`} />
                  <div className="relative z-10 min-w-0 flex-1 py-4 pl-5 pr-3 sm:py-5">
                    <p className={`text-[11px] font-bold uppercase tracking-[0.18em] text-[#C08A16]`}>Step {String(i + 1).padStart(2, '0')}</p>
                    <h3 className={`mt-1 text-[15px] font-extrabold uppercase leading-snug tracking-wide text-[#9A6A0C]`}>{s.title}</h3>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-brand-ink/70">{s.text}</p>
                  </div>
                  <div className="relative z-10 grid w-[90px] shrink-0 place-items-center">
                    <motion.span className={`relative grid h-12 w-12 place-items-center rounded-full bg-white shadow-[0_10px_24px_-8px_rgba(0,0,0,.45)] text-[#9A6A0C]`}
                      initial={{ scale: 0 }} whileInView={{ scale: 1 }} viewport={view} transition={{ type: 'spring', stiffness: 260, damping: 14, delay: 0.35 + i * 0.12 }}>
                      <motion.span aria-hidden className="absolute inset-0 rounded-full ring-2 ring-white"
                        animate={{ scale: [1, 1.5], opacity: [0.9, 0] }} transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 2.4, delay: 1.2 + i * 1, ease: 'easeOut' }} />
                      <Icon className="relative h-5 w-5 transition-transform duration-300 group-hover:scale-110" strokeWidth={1.8} />
                    </motion.span>
                  </div>
                </div>
              </motion.li>
            );
          })}
        </ol>
      </div>
    </section>
    </MotionConfig>
  );
}

/** Colour sets for the branch wave cards: red, gold, maroon (gold uses dark text for readability) */
const WAVE_THEMES = [
  { body: 'from-[#D71920] to-[#9E0A14]', front: 'fill-[#D71920]', back: 'fill-[#F26B5B]/40', tag: 'text-[#FFD772]', text: 'text-white/90', link: 'text-white', bar: 'bg-[#FFD772]', badge: 'from-[#D71920] to-[#9E0A14] text-white' },
  { body: 'from-[#F2C14E] to-[#D99A1E]', front: 'fill-[#F2C14E]', back: 'fill-[#FFE9A8]', tag: 'text-[#7A0610]', text: 'text-[#4A070B]', link: 'text-[#7A0610]', bar: 'bg-[#7A0610]', badge: 'from-[#F2C14E] to-[#D99A1E] text-[#7A0610]' },
  { body: 'from-[#8E0B16] to-[#4A070B]', front: 'fill-[#8E0B16]', back: 'fill-[#C8101C]/35', tag: 'text-[#FFD772]', text: 'text-white/85', link: 'text-white', bar: 'bg-[#FFD772]', badge: 'from-[#8E0B16] to-[#4A070B] text-[#FFD772]' },
];

function BranchPreview() {
  const branches = useBranches();
  if (!branches.length) return null;
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-brand-blush via-[#FFF8EE] to-brand-sand py-20 sm:py-24">
      <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#E9C46A] to-transparent" />
      <div className="container-x relative">
        {/* Heading row: title stays centred; the "See all" button sits at the right of the same row on desktop, under the title on smaller screens */}
        <div className="relative mx-auto max-w-5xl">
          <LuxHeading title="Branches near you" subtitle={`${branches.length} branches across ${new Set(branches.map((b) => b.district)).size} districts.`} />
          <div className="mt-6 flex justify-center lg:absolute lg:right-0 lg:top-1 lg:mt-0">
            <Link to="/branches" className={`${CTA} bg-white text-[#9E0A14] shadow-[0_10px_24px_-14px_rgba(122,13,18,.5)] ring-1 ring-[#D71920]/40 hover:text-white hover:ring-[#D71920]`}>
              <span aria-hidden className={HOVER_FILL + ' from-[#D71920] to-[#7A0610]'} />
              <span className={SHINE} />
              <span className="relative">See all branches &amp; map</span>
              <span className="relative grid h-9 w-9 place-items-center rounded-full bg-[#B3121E] text-[#FFD772] transition duration-300 group-hover/cta:translate-x-0.5 group-hover/cta:bg-[#FFD772] group-hover/cta:text-[#7A0610]"><ArrowRight className="h-4 w-4" /></span>
            </Link>
          </div>
        </div>
        {/* Wave cards: white top with icon + name, brand-colour wave bottom with address and actions */}
        <div className="mx-auto mt-12 flex max-w-5xl flex-wrap justify-center gap-7">
          {branches.slice(0, 3).map((b, i) => {
            const t = WAVE_THEMES[i % WAVE_THEMES.length];
            return (
              <div key={b.id} className="group relative flex w-full max-w-[300px] flex-col overflow-hidden rounded-[26px] bg-white sm:w-[calc(50%-14px)] sm:max-w-none lg:w-[calc(33.333%-19px)] shadow-[0_18px_40px_-22px_rgba(122,6,16,.45)] transition duration-500 hover:-translate-y-2 hover:shadow-[0_30px_60px_-24px_rgba(122,6,16,.55)]">
                <div className="flex flex-col items-center px-5 pb-10 pt-6 text-center sm:px-6 sm:pb-12 sm:pt-8">
                  <span className={`grid h-14 w-14 place-items-center rounded-full bg-gradient-to-b text-xl font-extrabold shadow-[0_10px_22px_-10px_rgba(122,6,16,.7)] ring-4 ring-[#FFF4D6] transition duration-500 group-hover:-translate-y-1 group-hover:scale-110 ${t.badge}`}>
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <h3 className="mt-3 text-lg font-bold leading-snug text-[#AB261D] sm:mt-4 sm:text-xl">{b.name}</h3>
                </div>
                <div className={`relative flex flex-1 flex-col items-center bg-gradient-to-b px-5 pb-6 pt-2 text-center sm:px-6 sm:pb-8 ${t.body}`}>
                  <svg aria-hidden viewBox="0 0 400 60" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-[calc(100%-1px)] h-12 w-full">
                    <path d="M0 18 C 90 45, 200 0, 280 22 S 380 30, 400 10 L400 60 L0 60Z" className={`origin-bottom transition-transform duration-700 group-hover:-translate-x-3 group-hover:scale-y-125 ${t.back}`} />
                    <path d="M0 32 C 80 6, 160 6, 230 26 S 360 52, 400 22 L400 60 L0 60Z" className={`origin-bottom transition-transform duration-700 group-hover:scale-y-[1.35] ${t.front}`} />
                  </svg>
                  <p className={`text-[11px] font-bold uppercase tracking-[0.2em] ${t.tag}`}>{b.district}</p>
                  <p className={`mt-3 flex-1 text-sm leading-relaxed ${t.text}`}>{b.address}, {b.district} – {b.pincode}</p>
                  <div className={`mt-5 flex items-center justify-center gap-8 text-[13px] font-bold uppercase sm:mt-6 sm:gap-10 sm:text-sm tracking-wider ${t.link}`}>
                    <a href={`tel:${b.phone.replace(/\s/g, '')}`} className="group/l inline-flex flex-col items-center gap-1.5">
                      <span className="inline-flex items-center gap-1.5"><Phone className="h-4 w-4" />Call</span>
                      <span aria-hidden className={`h-0.5 w-6 rounded-full transition-all duration-300 group-hover/l:w-full ${t.bar}`} />
                    </a>
                    {b.latitude != null && (
                      <a href={`https://www.google.com/maps/dir/?api=1&destination=${b.latitude},${b.longitude}`} target="_blank" rel="noreferrer" className="group/l inline-flex flex-col items-center gap-1.5">
                        <span className="inline-flex items-center gap-1.5"><Navigation className="h-4 w-4" />Directions</span>
                        <span aria-hidden className={`h-0.5 w-6 rounded-full transition-all duration-300 group-hover/l:w-full ${t.bar}`} />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/** Home "Contact Us" block: call / WhatsApp / enquire cards; the full enquiry form lives on the Contact page */
function EnquirySection() {
  const { site } = useSite();
  const c = site?.content.contact;
  const wa = c?.whatsapp?.replace(/\D/g, '');
  const cards: { I: typeof Phone; value: string; text: string; tag: string; action: string; href: string; external?: boolean; internal?: boolean }[] = c ? [
    { I: Phone, value: c.phone, text: 'Talk to our team about vehicle finance or gold loans.', tag: 'Call', action: 'Call Us Now', href: `tel:${c.phone.replace(/\s/g, '')}` },
    ...(wa ? [{ I: MessageCircle, value: `+${wa}`, text: 'Chat with us on WhatsApp for quick answers.', tag: 'WhatsApp', action: 'Chat Now', href: `https://wa.me/${wa}`, external: true }] : []),
    { I: Send, value: 'Send an enquiry', text: 'Leave your details and a branch executive will call you back.', tag: 'Enquire', action: 'Enquire Now', href: '/contact', internal: true },
  ] : [];
  return (
    <section id="enquiry" className="relative overflow-hidden bg-gradient-to-br from-[#FFE9A8] via-[#F7CD5E] to-[#E3AE3A] py-16 text-[#4A070B] sm:py-20">
      <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#B3121E] via-[#7A0610] to-[#B3121E]" />
      <span aria-hidden className="pointer-events-none absolute left-1/2 top-0 h-80 w-[56rem] -translate-x-1/2 rounded-full bg-white/40 blur-3xl" />
      <span aria-hidden className="pointer-events-none absolute -bottom-32 right-0 h-80 w-80 rounded-full bg-[#D71920]/10 blur-3xl" />
      <div className="container-x relative">
        <LuxHeading oneLine title="Contact Us" subtitle="Call us, chat on WhatsApp or send an enquiry – we are happy to help." />

        <div className="mx-auto mt-10 grid max-w-5xl gap-4 md:grid-cols-3">
          {cards.map(({ I, value, text, tag, action, href, external, internal }) => (
            <div key={tag} className="group mx-auto flex w-full max-w-[340px] flex-col rounded-2xl bg-white/80 p-4 shadow md:max-w-none sm:p-5-[0_18px_40px_-24px_rgba(122,13,18,.6)] ring-1 ring-white backdrop-blur-sm transition duration-300 hover:-translate-y-1 hover:bg-white hover:ring-[#9E0A14]/40">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-b from-[#C8101C] to-[#7A0610] text-[#FFD772] shadow-[0_8px_20px_-8px_rgba(122,6,16,.8)] transition group-hover:scale-105">
                <I className="h-[18px] w-[18px]" />
              </span>
              <p className="mt-4 text-base font-bold leading-snug text-[#6A0710] [overflow-wrap:anywhere]">{value}</p>
              <p className="mt-1.5 flex-1 text-[13px] leading-relaxed text-brand-ink/70">{text}</p>
              <div className="mt-4 flex items-center justify-between gap-3">
                <span className="rounded-full bg-[#FFF1CC] px-3 py-1 text-xs font-semibold text-[#7A0610] ring-1 ring-[#E3AE3A]/60">{tag}</span>
                {internal
                  ? <Link to={href} className="inline-flex items-center gap-1.5 text-sm font-bold text-[#9E0A14] transition hover:gap-2.5 hover:text-[#D71920]">{action}<ArrowRight className="h-4 w-4" /></Link>
                  : <a href={href} target={external ? '_blank' : undefined} rel={external ? 'noreferrer' : undefined}
                      className="inline-flex items-center gap-1.5 text-sm font-bold text-[#9E0A14] transition hover:gap-2.5 hover:text-[#D71920]">{action}<ArrowRight className="h-4 w-4" /></a>}
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <HeroSlider />
      <RateStrip />
      <Services />
      <Promos />
      <WhyChoose />
      <HowItWorks />
      <BranchPreview />
      <EnquirySection />
    </>
  );
}
