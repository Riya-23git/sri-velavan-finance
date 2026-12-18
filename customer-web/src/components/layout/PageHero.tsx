import type { ReactNode } from 'react';
/** art: picture in the right column (large screens only). banner: a wide picture shown full width under the text, on every screen. */
export function PageHero({ title, subtitle, children, tone = 'red', art, banner }: { title: string; subtitle?: string; children?: ReactNode; tone?: 'red' | 'gold'; art?: ReactNode; banner?: ReactNode }) {
  const bg = tone === 'red' ? 'bg-gradient-to-br from-brand-red via-[#B8141B] to-brand-deep text-white' : 'bg-[#1c1206] text-white';
  return (
    <section className={`relative overflow-hidden ${bg}`}>
      <div className="vel-pattern pointer-events-none absolute inset-0 opacity-70" />
      {tone === 'gold' && <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-brand-gold/35 blur-[100px]" />}
      <div className="container-x relative grid items-center gap-8 py-14 sm:py-20 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <h1 className={`text-4xl font-extrabold leading-[1.05] sm:text-5xl lg:text-6xl ${tone === 'gold' ? 'gold-text' : ''}`}>{title}</h1>
          {subtitle && <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/80">{subtitle}</p>}
          {children}
        </div>
        {art && <div className="hidden lg:block">{art}</div>}
        {banner && <div className="lg:col-span-2">{banner}</div>}
      </div>
    </section>
  );
}
