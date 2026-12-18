import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Car, Gem } from 'lucide-react';
import { useSite } from '../../context/SiteContext';

/** Hero buttons: pill with an icon circle at the end; a light sheen sweeps across on hover */
const CTA = 'group relative inline-flex items-center gap-1.5 overflow-hidden whitespace-nowrap rounded-full py-1.5 pl-3.5 pr-1.5 text-[13px] font-bold tracking-[0.01em] transition duration-300 hover:-translate-y-0.5 active:translate-y-0 min-[360px]:text-[14px] sm:gap-2.5 sm:pl-6 sm:text-[15.5px]';
const SHINE = 'pointer-events-none absolute inset-y-0 -left-1/3 w-1/4 -skew-x-12 bg-white/30 transition-all duration-700 group-hover:left-[115%]';

/** How long each banner stays before moving on automatically */
const SLIDE_MS = 4000;

/** Hero banners (public/hero). Each banner already carries its own Tamil text and logo; `alt` says what it shows.
 *  All four are 1752 × 897 and the frame has that shape, full width, so each banner fills it edge to edge with nothing
 *  cut off. (Banner 4 came as 1672 × 941; it was brought to 1752 × 897 by widening it ~5% and trimming ~2% off its
 *  top and bottom edges.) */
const BANNERS = [
  {
    src: '/hero/banner-1.jpg', w: 1752, h: 897, title: 'Vehicle loan & gold loan',
    alt: 'Sri Velavan Finance: vehicle loan, easy and quick, with fast approval, low interest, an EMI plan that suits you and few documents. Gold jewel loan: instant money on the value of your gold, high valuation, low interest, safe service.',
  },
  {
    src: '/hero/banner-2.jpg', w: 1754, h: 897, title: 'Auto finance loan & gold loan',
    alt: 'Sri Velavan Finance: Auto Finance Loan with low interest, quick approval, simple documents and flexible EMI. Gold Loan: more money for the full value of your gold, low interest, quick approval, safe and trusted service.',
  },
  {
    src: '/hero/banner-3.jpg', w: 1752, h: 897, title: 'Auto finance loan & gold loan',
    alt: 'Sri Velavan Finance: Auto Finance Loan for trucks, autos, cars and bikes, and Gold Loan. Quick loan approval, low interest rate, simple documents, fast service. Apply today.',
  },
  {
    src: '/hero/banner-4.jpg', w: 1752, h: 897, title: 'Auto finance loan & gold loan',
    alt: 'Sri Velavan Finance, your trusted financial partner: Auto Finance Loan for car, bike, auto and commercial vehicle with quick approval, low interest and simple documents. Gold Loan: instant loan on your jewels, high valuation, quick amount, safe service. Apply now.',
  },
];

/** Home hero: full-width banner slider (auto-advances, swipe / drag, keyboard arrows, dots). */
export function HeroSlider() {
  const { site } = useSite();
  const reduce = useReducedMotion() ?? false;
  const n = BANNERS.length;

  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState(1);
  const [hover, setHover] = useState(false);   // mouse over, or keyboard focus inside the slider
  const go = useCallback((to: number, d?: number) => {
    setDir(d ?? (to > index ? 1 : -1));
    setIndex(((to % n) + n) % n);
  }, [n, index]);
  const next = useCallback(() => go(index + 1, 1), [go, index]);
  const prev = useCallback(() => go(index - 1, -1), [go, index]);

  // Auto-advance; restarts whenever the slide changes, stops while hovered / focused / tab hidden
  const running = n > 1 && !hover;
  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => { if (document.visibilityState === 'visible') next(); }, SLIDE_MS);
    return () => clearTimeout(t);
  }, [running, index, next]);

  // Load the next banner ahead so it is ready when the slide moves
  useEffect(() => { const img = new Image(); img.src = BANNERS[(index + 1) % n].src; }, [index, n]);

  const h = site?.content.hero;
  const b = BANNERS[index];

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-brand-sand via-[#FFFDF6] to-white pb-14 sm:pb-20"
      aria-roledescription="carousel" aria-label="Our loans"
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') setHover(true); }} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setHover(false); }}
      onFocus={(e) => { if ((e.target as HTMLElement).matches(':focus-visible')) setHover(true); }} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setHover(false); }}
      onKeyDown={(e) => { if (e.key === 'ArrowRight') next(); if (e.key === 'ArrowLeft') prev(); }}>
      {/* Page title for screen readers / SEO – editable in Admin → Content → Homepage headline */}
      <h1 className="sr-only">{h ? `${h.headline} ${h.highlight}` : 'Sri Velavan Finance'}</h1>

      {/* One full-width frame for all banners, edge to edge, in the banners' own shape. */}
      <div className="relative aspect-[1752/897] w-full overflow-hidden bg-[#FFD21F]"
        aria-live={running ? 'off' : 'polite'}>
          <AnimatePresence initial={false} custom={dir}>
            <motion.div key={index} custom={dir} className="absolute inset-0 cursor-grab active:cursor-grabbing"
              initial={reduce ? { opacity: 0 } : { opacity: 0, x: `${dir * 8}%`, scale: 1.02 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, x: `${dir * -8}%` }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              drag={reduce ? false : 'x'} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.18}
              onDragEnd={(_, info) => { if (info.offset.x < -70) next(); else if (info.offset.x > 70) prev(); }}
              role="group" aria-roledescription="slide" aria-label={`${index + 1} of ${n}: ${b.title}`}>
              <img src={b.src} alt={b.alt} width={b.w} height={b.h} draggable={false}
                {...{ fetchpriority: index === 0 ? 'high' : 'auto' }} className="h-full w-full select-none object-cover" />
            </motion.div>
          </AnimatePresence>
      </div>

      <div className="container-x relative">
        {/* Slide dots – bottom centre; active dot stretches into a pill that fills until the next slide */}
        <div className="mt-2.5 flex items-center justify-center gap-0.5 sm:mt-4 sm:gap-1" role="tablist" aria-label="Choose slide">
          {BANNERS.map((bn, i) => {
            const active = i === index;
            return (
              <button key={bn.src} type="button" role="tab" aria-selected={active} aria-label={`Slide ${i + 1}: ${bn.title}`} onClick={() => go(i)}
                className="group rounded-full p-1.5 sm:p-2">
                <span className={`relative block h-2.5 overflow-hidden rounded-full transition-all duration-500 ease-[cubic-bezier(.22,1,.36,1)] sm:h-3 ${active ? 'w-10 bg-[#F3D79A] ring-1 ring-[#E3AE3A] sm:w-12' : 'w-2.5 bg-[#E3AE3A]/45 group-hover:scale-125 group-hover:bg-[#C8111C] sm:w-3'}`}>
                  {active && (
                    <motion.span key={`${index}-${running}`} className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[#C8111C] to-[#7A0610]"
                      initial={{ width: running ? '0%' : '100%' }} animate={{ width: '100%' }}
                      transition={{ duration: running ? SLIDE_MS / 1000 : 0.3, ease: 'linear' }} />
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {/* Phones: two equal buttons side by side; larger screens: centred pair. Red-maroon + gold, matching the navbar. */}
        <div className="mx-auto mt-2.5 grid max-w-md grid-cols-2 gap-2.5 sm:mt-4 sm:flex sm:max-w-none sm:items-center sm:justify-center sm:gap-3">
          <Link to="/auto-finance" className={`${CTA} bg-gradient-to-b from-[#D0141E] via-[#A90B16] to-[#7A0610] text-white ring-1 ring-[#F5C451]/80 shadow-[0_14px_28px_-14px_rgba(122,6,16,.9)]`}>
            <span className={SHINE} aria-hidden />
            <Car className="hidden h-[18px] w-[18px] shrink-0 text-[#F5C451] sm:block" />
            <span className="relative">Auto Finance</span>
            <span className="relative ml-auto grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-b from-[#FFE9A8] to-[#E7AE36] text-[#7A0610] transition-transform duration-300 group-hover:translate-x-0.5 sm:ml-1 sm:h-9 sm:w-9"><ArrowRight className="h-4 w-4" /></span>
          </Link>
          <Link to="/gold-loan" className={`${CTA} bg-gradient-to-b from-[#FFE9A8] via-[#F7CD62] to-[#E7AE36] text-[#4A070B] ring-1 ring-[#E3AE3A] shadow-[0_14px_28px_-14px_rgba(180,120,20,.9)]`}>
            <span className={SHINE} aria-hidden />
            <Gem className="hidden h-[18px] w-[18px] shrink-0 text-[#A90B16] sm:block" />
            <span className="relative">Gold Loan</span>
            <span className="relative ml-auto grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-b from-[#C8111C] to-[#7A0610] text-[#FFD772] transition-transform duration-300 group-hover:translate-x-0.5 sm:ml-1 sm:h-9 sm:w-9"><ArrowRight className="h-4 w-4" /></span>
          </Link>
        </div>
      </div>
    </section>
  );
}
