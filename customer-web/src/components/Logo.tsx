/**
 * Brand logo – the official Sri Velavan Finance (SVF) logo from /public/logo.jpg.
 * To change it, replace customer-web/public/logo.jpg (square image works best).
 */
export function LogoMark({ className = 'h-10 w-10' }: { className?: string }) {
  return <img src="/logo.jpg" alt="" className={`${className} rounded-xl object-cover shadow-sm`} />;
}

/** light = on a dark background (footer); onYellow = on the light cream/yellow navbar (dark "Finance" text for contrast) */
export function Logo({ light = false, onYellow = false }: { light?: boolean; onYellow?: boolean }) {
  const sub = light ? 'text-brand-yellow' : onYellow ? 'text-brand-deep' : 'text-brand-gold';
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark className={`h-11 w-11 ${onYellow ? '!shadow-none' : ''}`} />
      <span className="leading-none">
        <span className={`block font-display text-[1.05rem] font-extrabold tracking-tight ${light ? 'text-white' : 'text-brand-red'}`}>Sri Velavan</span>
        <span className={`block text-[0.7rem] font-bold tracking-[0.18em] ${sub}`}>Finance</span>
      </span>
    </span>
  );
}
