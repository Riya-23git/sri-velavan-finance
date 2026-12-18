import type { LucideIcon } from 'lucide-react';

/** Shared look of the Home page (maroon, red and gold): headings, pill buttons, labels and icon chips. Used on every public page so they all match. */

/** Small uppercase label above a title (add colours where used) */
export const EYEBROW = 'inline-flex items-center rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] ring-1';
/** Gold icon chip */
export const CHIP = 'grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-b from-[#FFE9A8] to-[#E3AE3A] text-[#7A0610] shadow-[0_6px_14px_-8px_rgba(122,6,16,.7)]';
/** Pill button with a round arrow on the right (add colours where used) */
export const CTA = 'group/cta relative inline-flex items-center gap-3 overflow-hidden whitespace-nowrap rounded-full py-1.5 pl-6 pr-1.5 text-[15px] font-bold transition duration-300 hover:-translate-y-0.5 active:translate-y-0';
/** Colour layer that sweeps across a CTA pill on hover (add the gradient colours where used) */
export const HOVER_FILL = 'pointer-events-none absolute inset-0 origin-left scale-x-0 rounded-full bg-gradient-to-b transition-transform duration-500 ease-out group-hover/cta:scale-x-100';
/** Light sheen that runs across a CTA pill on hover */
export const SHINE = 'pointer-events-none absolute inset-y-0 -left-1/3 w-1/4 -skew-x-12 bg-white/35 transition-all duration-700 group-hover/cta:left-[115%]';

/** Ready-made CTA colour sets, as on the Home page */
export const CTA_RED = 'bg-gradient-to-b from-[#D0141E] via-[#A90B16] to-[#7A0610] text-white ring-1 ring-[#F5C451]/80 shadow-[0_14px_28px_-14px_rgba(122,6,16,.9)]';
export const CTA_GOLD = 'bg-gradient-to-b from-[#FFE9A8] to-[#E7AE36] text-[#5E050C] shadow-[0_14px_30px_-14px_rgba(0,0,0,.6)] ring-1 ring-[#FFE9A8] hover:text-[#FFD772] hover:ring-2 hover:ring-[#FFD772]';
/** Arrow circle for CTA_RED / CTA_GOLD */
export const ARROW_GOLD = 'relative grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-b from-[#FFE9A8] to-[#E7AE36] text-[#7A0610] transition-transform duration-300 group-hover/cta:translate-x-0.5';
export const ARROW_MAROON = 'relative grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#9E0A14] text-[#FFD772] transition duration-300 group-hover/cta:translate-x-0.5 group-hover/cta:bg-[#FFD772] group-hover/cta:text-[#7A0610]';

/** Centred heading with the gold underline bar. oneLine keeps the subtitle on one line from md up; "always" does so on phones too (short subtitles only). */
export function LuxHeading({ title, subtitle, light = false, oneLine = false, as: Tag = 'h2' }: { title: string; subtitle?: string; light?: boolean; oneLine?: boolean | 'always'; as?: 'h1' | 'h2' }) {
  return (
    <div className={`mx-auto text-center ${oneLine ? 'max-w-4xl' : 'max-w-2xl'}`}>
      <Tag className={`text-3xl font-extrabold capitalize leading-[1.1] tracking-tight sm:text-4xl lg:text-[2.75rem] ${light ? 'text-white' : 'text-[#AB261D]'}`}>{title}</Tag>
      <span aria-hidden className={`mx-auto mt-4 block h-1 w-20 rounded-full bg-gradient-to-r from-[#F5C451] to-[#C08A16]`} />
      {subtitle && <p className={`mx-auto mt-4 ${oneLine === 'always' ? 'whitespace-nowrap text-sm min-[360px]:text-base md:text-lg' : oneLine ? 'text-lg max-w-xl md:max-w-none md:whitespace-nowrap md:text-base lg:text-lg' : 'text-lg max-w-xl'} leading-relaxed ${light ? 'text-white/80' : 'text-brand-ink/70'}`}>{subtitle}</p>}
    </div>
  );
}

/** White pill with a red outline, for the second action next to a CTA_RED / CTA_GOLD */
export const CTA_WHITE = 'bg-white text-[#9E0A14] shadow-[0_10px_24px_-14px_rgba(122,13,18,.5)] ring-1 ring-[#D71920]/40 hover:text-white hover:ring-[#D71920]';
/** Ivory card with a gold line */
export const CARD = 'rounded-3xl bg-gradient-to-br from-[#FFFCF5] via-[#FFF6E6] to-[#FBEAD0] shadow-[0_24px_50px_-30px_rgba(122,6,16,.45)] ring-1 ring-[#E9C46A]/80';
/** Section backgrounds */
export const BG_CREAM = 'bg-gradient-to-b from-brand-sand via-[#FFFBF2] to-brand-blush';
export const BG_MAROON = 'bg-gradient-to-br from-[#C8101C] via-[#9E0A14] to-[#6A0710]';
/** Gold line across the top or bottom of a maroon section */
export const GOLD_LINE = 'pointer-events-none absolute inset-x-0 h-[3px] bg-gradient-to-r from-[#FFE9A8] via-[#E3AE3A] to-[#FFE9A8]';

/** Page banner: maroon with a soft gold glow and a centred title */
export function LuxHero({ title, subtitle, oneLine }: { title: string; subtitle?: string; oneLine?: boolean }) {
  return (
    <section className={`relative overflow-hidden ${BG_MAROON} py-14 sm:py-20`}>
      <div aria-hidden className="vel-pattern pointer-events-none absolute inset-0 opacity-50" />
      <span aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#F5C451]/20 blur-3xl" />
      <span aria-hidden className={`${GOLD_LINE} bottom-0`} />
      <div className="container-x relative"><LuxHeading as="h1" light oneLine={oneLine} title={title} subtitle={subtitle} /></div>
    </section>
  );
}

/** Colours for the tilted cards, in turn: red, gold, maroon */
const TILT_THEMES = [
  { back: 'from-[#F0434A] to-[#B3121E]', chip: 'bg-[#FDE3E4] text-[#C8101C]', num: 'text-[#C8101C]', bar: 'bg-[#D71920]' },
  { back: 'from-[#FFD772] to-[#E3AE3A]', chip: 'bg-[#FFF1CC] text-[#9A6A0C]', num: 'text-[#C08A16]', bar: 'bg-[#E3AE3A]' },
  { back: 'from-[#9E0A14] to-[#4A070B]', chip: 'bg-[#F6E1E2] text-[#7A0610]', num: 'text-[#7A0610]', bar: 'bg-[#7A0610]' },
];

/** Tilted card: a white card turned slightly left over a coloured card turned right; both straighten on hover */
export function TiltCard({ index: i, icon: Icon, label, title, text }: { index: number; icon: LucideIcon; label: string; title: string; text: string }) {
  const t = TILT_THEMES[i % TILT_THEMES.length];
  return (
    <div className="group relative mx-auto w-full max-w-[290px] sm:max-w-[330px]">
      <span aria-hidden className={`absolute inset-0 rotate-[6deg] rounded-[30px] bg-gradient-to-br shadow-[0_18px_36px_-18px_rgba(122,6,16,.55)] transition duration-500 group-hover:rotate-[9deg] ${t.back}`} />
      <div className="relative flex h-full flex-col items-center rounded-[30px] bg-white px-5 pb-6 pt-5 text-center sm:px-7 sm:pb-8 sm:pt-7 shadow-[0_16px_34px_-16px_rgba(0,0,0,.35)] ring-1 ring-black/[0.03] transition duration-500 -rotate-[2deg] group-hover:rotate-0 group-hover:-translate-y-1">
        <span className={`grid h-11 w-11 place-items-center rounded-full ${t.chip}`}><Icon className="h-5 w-5" /></span>
        <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.3em] text-brand-ink/50">{label}</p>
        <p className={`text-4xl font-extrabold leading-none tracking-tight sm:text-5xl ${t.num}`}>{String(i + 1).padStart(2, '0')}</p>
        <h3 className="mt-3 text-[15px] font-extrabold uppercase tracking-[0.12em] text-[#9E0A14] sm:mt-4 sm:text-base">{title}</h3>
        <span aria-hidden className={`mt-3 h-[3px] w-10 rounded-full transition-all duration-500 group-hover:w-16 ${t.bar}`} />
        <p className="mt-3 text-sm leading-relaxed text-brand-ink/70">{text}</p>
      </div>
    </div>
  );
}
