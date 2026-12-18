import { useEffect, useId, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Menu, Phone, UserRound, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSite } from '../../context/SiteContext';

type Item = { to: string; label: string };
type NavEntry = Item & { menu?: Item[] };

/** Left of the badge (Home + the two loan menus) and right of it. Menu items only point at pages / sections that exist. */
const NAV_LEFT: NavEntry[] = [
  { to: '/', label: 'Home' },
  { to: '/auto-finance', label: 'Auto Finance', menu: [
    { to: '/auto-finance', label: 'Vehicle loans' },
    { to: '/auto-finance#calculator', label: 'EMI calculator' },
    { to: '/calculator', label: 'Loan calculator' },
  ] },
  { to: '/gold-loan', label: 'Gold Loan', menu: [
    { to: '/gold-loan', label: 'Gold & silver loans' },
    { to: '/gold-loan#calculator', label: 'Gold loan calculator' },
    { to: '/calculator', label: 'Loan calculator' },
  ] },
];
const NAV_RIGHT: NavEntry[] = [
  { to: '/branches', label: 'Our Branches' },
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact Us' },
];
/** Flat list (kept as an export for anything that lists the main pages) */
export const NAV: Item[] = [...NAV_LEFT, ...NAV_RIGHT].map(({ to, label }) => ({ to, label }));

/** Nav text: large, bright and slightly shadowed so it reads clearly on the red ribbon */
const LINK = 'relative inline-flex items-center gap-1.5 whitespace-nowrap py-2 text-[15px] font-semibold tracking-[0.015em] [text-shadow:0_1px_2px_rgba(60,0,4,.45)] transition-colors duration-200 2xl:text-[16px]';
const linkTone = (active: boolean) => (active ? 'text-[#FFD772]' : 'text-white hover:text-[#FFD772]');

/** The red ribbon (left half: frame edge -> badge edge, 600 x 100; the right half is the same drawing mirrored).
 *  Rounded, slightly raised end; the top edge eases down into the badge. Fine gold lines run along both edges and once
 *  more just inside the red, for a clean, premium finish with nothing crossing the menu words. */
const RED = 'M0,30 C0,15 9,8 24,8 C140,9 250,15 360,15 C440,15 505,20 548,31 C572,37 589,43 600,46 L600,86 L24,86 C9,86 0,79 0,66 Z';
const TOP = 'M2,26 C4,14 11,9 24,9 C140,10 250,16 360,16 C440,16 505,21 548,32 C572,38 589,44 600,47';
const INNER = 'M12,30 C14,21 19,17 30,17 C140,18 250,23 360,23 C440,23 500,27 545,37 C570,43 588,49 600,52';
function Ribbon({ mirror = false }: { mirror?: boolean }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg className={`pointer-events-none absolute inset-0 h-full w-full ${mirror ? '-scale-x-100' : ''}`} viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id={`r${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#C8111C" /><stop offset=".55" stopColor="#A10B15" /><stop offset="1" stopColor="#7A0610" />
        </linearGradient>
        <linearGradient id={`h${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity=".14" /><stop offset=".25" stopColor="#fff" stopOpacity=".07" /><stop offset=".7" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".12" />
        </linearGradient>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#C98F22" /><stop offset=".25" stopColor="#F6D06A" /><stop offset=".55" stopColor="#FFF0B8" /><stop offset=".8" stopColor="#E8B443" /><stop offset="1" stopColor="#C98F22" />
        </linearGradient>
      </defs>
      {/* soft gold band under the ribbon */}
      <path d="M0,62 C0,84 10,94 30,94 L600,94 L600,80 L0,80 Z" fill={`url(#g${id})`} />
      <path d={RED} fill={`url(#r${id})`} />
      <path d={RED} fill={`url(#h${id})`} />
      {/* fine gold lines: top edge, and an inner line just inside the red */}
      <path d={TOP} fill="none" stroke={`url(#g${id})`} strokeWidth="2" vectorEffect="non-scaling-stroke" />
      <path d={INNER} fill="none" stroke={`url(#g${id})`} strokeOpacity=".55" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      <path d="M24,80 L600,80" fill="none" stroke={`url(#g${id})`} strokeOpacity=".55" strokeWidth="1" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** A top-level link, or a link + ▾ menu (opens on hover, focus or click; Esc / outside click closes) */
function NavItem({ item }: { item: NavEntry }) {
  const loc = useLocation();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const menuId = useId();
  useEffect(() => setOpen(false), [loc.pathname, loc.hash]);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', away); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, [open]);

  if (!item.menu) {
    return (
      <NavLink to={item.to} end={item.to === '/'} className={({ isActive }) => `${LINK} ${linkTone(isActive)}`}>
        {({ isActive }) => (<>
          {item.label}
          {isActive && <motion.span layoutId="ribbon-dot" className="absolute -bottom-0.5 left-0 right-0 h-[2.5px] rounded-full bg-[#F5C451]" />}
        </>)}
      </NavLink>
    );
  }

  const active = loc.pathname.startsWith(item.to);
  return (
    <div ref={ref} className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button type="button" className={`${LINK} ${linkTone(active || open)}`} aria-expanded={open} aria-controls={menuId} onClick={() => setOpen((o) => !o)}>
        {item.label}
        <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} strokeWidth={2.6} />
        {active && <motion.span layoutId="ribbon-dot" className="absolute -bottom-0.5 left-0 right-5 h-[2.5px] rounded-full bg-[#F5C451]" />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div id={menuId} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} transition={{ duration: 0.16 }}
            className="absolute left-1/2 top-full z-20 w-60 -translate-x-1/2 pt-3">
            <div className="overflow-hidden rounded-2xl border border-[#F0D48A] bg-[#FFFBF2] p-1.5 shadow-[0_18px_40px_-16px_rgba(74,7,11,.45)]">
              {item.menu.map((m) => (
                <Link key={m.label} to={m.to} className="block rounded-xl px-4 py-3 text-[15px] font-semibold text-brand-ink transition hover:bg-brand-red/[0.07] hover:text-brand-red">
                  {m.label}
                </Link>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function PhonePill({ phone, compact = false }: { phone: string; compact?: boolean }) {
  return (
    <a href={`tel:${phone.replace(/\s/g, '')}`} aria-label={`Call ${phone}`}
      className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-gradient-to-b from-[#FFE9A8] via-[#F7CD62] to-[#E7AE36] font-bold text-[#3A1206] shadow-[0_6px_16px_-8px_rgba(74,7,11,.8),inset_0_1px_0_rgba(255,255,255,.7)] ring-1 ring-[#FBE3A0] transition hover:brightness-105 ${compact ? 'h-10 w-10 justify-center' : 'px-5 py-2.5 text-[15px] tracking-[0.02em]'}`}>
      <Phone className="h-4 w-4" fill="currentColor" strokeWidth={1.4} />
      {!compact && phone}
    </a>
  );
}

/** Logo + serif name in the cream badge at the centre of the ribbon */
function Badge({ small = false }: { small?: boolean }) {
  return (
    <Link to="/" aria-label="Sri Velavan Finance home"
      className={`relative z-10 flex shrink-0 items-center bg-gradient-to-b from-[#FFFDF8] via-[#FEF7EA] to-[#F8EAD3] shadow-[0_8px_22px_-10px_rgba(74,7,11,.45),inset_0_1px_0_#fff] ring-1 ring-[#F1DFBF] ${small ? 'gap-2 rounded-[15px] py-1 pl-1.5 pr-3.5' : 'h-[66px] gap-3.5 rounded-[25px] pl-5 pr-6'}`}>
      {!small && <span className="pointer-events-none absolute inset-[4px] rounded-[21px] ring-1 ring-inset ring-[#E9C46A]/70" aria-hidden />}
      <img src="/logo.jpg" alt="" className={`${small ? 'h-8 w-8 rounded-[10px]' : 'h-10 w-10 rounded-[11px]'} object-cover shadow-[0_4px_10px_-4px_rgba(122,13,18,.5)]`} />
      <span className={`${small ? 'h-6' : 'h-9'} w-[1.5px] bg-brand-red/70`} aria-hidden />
      <span className={`font-display font-extrabold tracking-tight leading-[1.05] text-[#8E0A12] ${small ? 'text-[14.5px]' : 'text-[19px]'}`}>
        Sri Velavan<br />Finance
      </span>
    </Link>
  );
}

export function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const { customer, visitor } = useAuth();
  const { site } = useSite();
  const loc = useLocation();
  useEffect(() => { setOpen(false); setHidden(false); }, [loc.pathname]);
  useEffect(() => {
    // Scrolling down hides the header, scrolling up brings it back; near the top it always shows.
    // Position is clamped to the page (rubber-band scrolling) and moves under 6px are ignored, so it doesn't flicker.
    let last = window.scrollY;
    const on = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const y = Math.max(0, Math.min(window.scrollY, max));
      setScrolled(y > 8);
      if (y < 90) { setHidden(false); last = y; return; }
      if (Math.abs(y - last) < 6) return;
      setHidden(y > last); last = y;
    };
    on(); window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  const tucked = hidden && !open; // never hide while the mobile menu is open
  const ann = site?.content.announcement;
  const phone = site?.content.contact.phone;
  const account = customer ? { to: '/dashboard', label: 'My Dashboard' } : visitor ? { to: '/login', label: `Hi, ${visitor.name}` } : { to: '/login', label: 'Sign in' };

  return (
    <>
      {ann?.enabled && ann.text && (
        <div className="bg-brand-deep text-center text-[13px] font-semibold text-brand-yellow">
          <Link to={ann.link || '/'} className="container-x block py-2 hover:underline">{ann.text}</Link>
        </div>
      )}
      {/* Cream frame holding the red-and-gold ribbon, with the name badge in the middle */}
      <header className={`sticky top-0 z-50 bg-[#FBF3E6]/95 backdrop-blur transition duration-300 ease-out has-[:focus-visible]:translate-y-0 motion-reduce:transition-none ${tucked ? '-translate-y-full' : ''} ${scrolled && !tucked ? 'shadow-[0_10px_30px_-18px_rgba(74,7,11,.55)]' : ''}`}>
        {/* Desktop (xl and up): two equal ribbon halves, so the badge sits exactly in the middle */}
        <div className="mx-auto hidden max-w-[1920px] px-4 py-1 xl:block">
          <div className="grid h-[80px] grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center">
            <div className="relative flex h-full items-center">
              <Ribbon />
              <nav className="relative flex w-full translate-y-[3px] items-center justify-evenly pl-[7%] pr-[14%]" aria-label="Main">
                {NAV_LEFT.map((n) => <NavItem key={n.to} item={n} />)}
              </nav>
            </div>
            <div className="relative z-10 -mx-3 flex items-center justify-center">
              <Badge />
            </div>
            <div className="relative flex h-full items-center">
              <Ribbon mirror />
              <nav className="relative flex w-full translate-y-[3px] items-center gap-5 pl-[14%] pr-4 min-[1440px]:gap-6 2xl:gap-8 2xl:pr-6" aria-label="More">
                {NAV_RIGHT.map((n) => <NavItem key={n.to} item={n} />)}
                <Link to={account.to} aria-label={account.label} title={account.label}
                  className="relative ml-auto grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#7A0610]/40 text-white ring-[1.5px] ring-[#F5C451] transition hover:bg-[#F5C451] hover:text-[#3A1206]">
                  <UserRound className="h-[18px] w-[18px]" />
                  {(customer || visitor) && <span aria-hidden className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-emerald-400 ring-2 ring-[#7A0610]" />}
                </Link>
                {phone && <span className="hidden min-[1760px]:inline-flex"><PhonePill phone={phone} /></span>}
                {phone && <span className="inline-flex min-[1760px]:hidden"><PhonePill phone={phone} compact /></span>}
              </nav>
            </div>
          </div>
        </div>

        {/* Below xl: badge on the ribbon, phone + menu buttons on the right */}
        <div className="px-3 py-1.5 xl:hidden">
          <div className="relative flex h-[52px] items-center justify-between overflow-hidden rounded-[20px] bg-gradient-to-b from-[#D0141E] via-[#A80C16] to-[#7E0710] pr-2 shadow-[inset_0_-3px_0_#E3AE3A]">
            <Badge small />
            <div className="flex items-center gap-2">
              {phone && <PhonePill phone={phone} compact />}
              <button className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-[#FCEBD5] ring-1 ring-[#F5C451]/70 transition hover:bg-[#F5C451] hover:text-[#3A1206]"
                onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="mobile-nav" aria-label="Menu">
                {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>
        <AnimatePresence>
          {open && (
            <motion.nav id="mobile-nav" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden xl:hidden" aria-label="Mobile">
              <div className="mx-3 mb-3 flex flex-col rounded-[22px] bg-gradient-to-b from-[#A80C16] to-[#7E0710] p-2.5 shadow-[inset_0_0_0_1px_rgba(245,196,81,.45)]">
                {[...NAV_LEFT, ...NAV_RIGHT].map((n) => (
                  <div key={n.to}>
                    <NavLink to={n.to} end={n.to === '/'} className={({ isActive }) => `flex items-center gap-2 rounded-xl px-3.5 py-3 text-[16.5px] font-semibold ${isActive ? 'bg-white/10 text-[#FFD772]' : 'text-white'}`}>
                      {n.label}
                    </NavLink>
                    {n.menu && (
                      <div className="mb-1 ml-4 border-l border-[#F5C451]/40 pl-2">
                        {n.menu.filter((m) => m.to !== n.to).map((m) => (
                          <Link key={m.label} to={m.to} className="block rounded-lg px-3 py-2.5 text-[15px] font-medium text-white/90 hover:text-[#FFD772]">{m.label}</Link>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
                <Link to={account.to} className="mt-2 inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#FFE9A8] via-[#F7CD62] to-[#E7AE36] px-5 py-3 font-bold text-[#3A1206]">
                  <UserRound className="h-4 w-4 shrink-0" /><span className="min-w-0 truncate">{account.label}</span>
                </Link>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>
    </>
  );
}
