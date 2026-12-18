import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion, MotionConfig } from 'framer-motion';
import { Facebook, Instagram, Youtube, Phone, MessageCircle, Send } from 'lucide-react';
import { useSite } from '../../context/SiteContext';

const LOANS: [string, string][] = [
  ['Two wheeler finance', '/auto-finance'],
  ['Four wheeler finance', '/auto-finance'],
  ['Heavy vehicle finance', '/auto-finance'],
  ['Gold loan – 22K', '/gold-loan'],
  ['Silver loan', '/gold-loan'],
  ['Loan calculator', '/calculator'],
];
const COMPANY: [string, string][] = [
  ['About us', '/about'],
  ['Our branches', '/branches'],
  ['Contact us', '/contact'],
  ['Sign in', '/login'],
  ['Privacy policy', '/policies/privacy'],
  ['Terms of use', '/policies/terms'],
];

/* Maroon footer. Phones: everything centred, simple stacked layout. Desktop: five columns. */
const ITEM = 'text-[13.5px] text-white/75 transition hover:text-[#FFD772]';
const ACCENT = 'text-[#FFD772]';
const VIEW = { once: true, amount: 0.15 } as const;

/* The whole grid starts animating when the footer enters view, so a column scrolled past quickly is never left hidden */
const GRID = { hidden: {}, show: { transition: { staggerChildren: 0.1 } } };
const COL = { hidden: { opacity: 0, y: 28 }, show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } } };
const BAR = { hidden: { scaleX: 0 }, show: { scaleX: 1, transition: { duration: 0.6, delay: 0.3, ease: 'easeOut' } } };

/** Column that fades up as part of the grid's stagger */
function Col({ className = '', children }: { i?: number; className?: string; children: ReactNode }) {
  return (
    <motion.div className={className} variants={COL}>
      {children}
    </motion.div>
  );
}

/** Heading with a gold bar that draws in under it */
function Title({ children }: { children: string }) {
  return (
    <h3 className="text-lg font-bold text-white">
      {children}
      <motion.span aria-hidden className="mx-auto mt-2 block h-[3px] w-10 origin-left rounded-full bg-gradient-to-r from-[#FFE9A8] to-[#E3AE3A] md:mx-0"
        variants={BAR} />
    </h3>
  );
}

function LinkList({ items }: { items: [string, string][] }) {
  return (
    <ul className="mt-4 space-y-2">
      {items.map(([label, to]) => (
        <li key={label}><Link to={to} className={`${ITEM} inline-block transition-transform hover:translate-x-1`}>{label}</Link></li>
      ))}
    </ul>
  );
}

/* Quick-contact button: phones = small tile (icon over label), desktop = pill (icon beside label) */
const ACTION = 'group flex flex-col items-center gap-1.5 rounded-2xl bg-white/5 px-2 py-3 text-[12.5px] font-semibold text-white/90 ring-1 ring-white/10 transition hover:-translate-y-0.5 hover:bg-white/10 hover:text-white md:min-w-[148px] md:flex-row md:gap-2 md:rounded-full md:py-1.5 md:pl-1.5 md:pr-4 md:text-[13px] md:hover:translate-x-1 md:hover:translate-y-0';
const ACTION_ICON = 'grid h-9 w-9 place-items-center rounded-full ring-1 transition md:h-8 md:w-8';

export function Footer() {
  const { site } = useSite();
  const c = site?.content;
  const year = new Date().getFullYear();
  const socials = c?.footer.socials;
  const phoneHref = c?.contact.phone ? `tel:${c.contact.phone.replace(/\s/g, '')}` : undefined;
  const waHref = c?.contact.whatsapp ? `https://wa.me/${c.contact.whatsapp.replace(/\D/g, '')}` : undefined;

  return (
    <MotionConfig reducedMotion="user">
    <footer className="relative overflow-hidden bg-gradient-to-br from-[#7A0610] via-[#5E050C] to-[#4A070B] text-white">
      {/* slow gold glow drifting across the top */}
      <motion.span aria-hidden className="pointer-events-none absolute -top-32 left-0 h-64 w-[40rem] rounded-full bg-[#F5C451]/10 blur-3xl"
        animate={{ x: ['-20%', '120%', '-20%'] }} transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }} />

      <motion.div variants={GRID} initial="hidden" whileInView="show" viewport={VIEW} className="container-x relative grid grid-cols-2 gap-x-6 gap-y-10 pb-10 pt-12 text-center md:grid-cols-3 md:pt-14 md:text-left lg:grid-cols-[1.3fr_1fr_1fr_1.25fr_0.95fr] lg:gap-x-8">
        <Col i={0} className="col-span-2 md:col-span-3 lg:col-span-1">
          <Link to="/" className="text-[26px] font-extrabold leading-tight tracking-tight text-white md:text-[28px]">Sri Velavan Finance</Link>
          {c?.footer.tagline && <p className="mx-auto mt-3 max-w-xs text-[13.5px] leading-relaxed text-white/75 md:mx-0">{c.footer.tagline}</p>}
        </Col>
        <Col i={1}>
          <Title>Loans</Title>
          <LinkList items={LOANS} />
        </Col>
        <Col i={2}>
          <Title>Company</Title>
          <LinkList items={COMPANY} />
        </Col>
        <Col i={3} className="col-span-2 md:col-span-1">
          <Title>Contact</Title>
          <ul className="mt-4 space-y-2 text-[13.5px] text-white/75">
            {c?.contact.phone && <li><a href={phoneHref} className={ITEM}>{c.contact.phone}</a></li>}
            {c?.contact.altPhone && <li><a href={`tel:${c.contact.altPhone.replace(/\s/g, '')}`} className={ITEM}>{c.contact.altPhone}</a></li>}
            {c?.contact.email && <li><a href={`mailto:${c.contact.email}`} className={`${ITEM} [overflow-wrap:anywhere]`}>{c.contact.email}</a></li>}
            {c?.contact.address && <li className="mx-auto max-w-[280px] leading-relaxed md:mx-0">{c.contact.address}</li>}
            {c?.contact.workingHours && <li className="pt-2"><span className="font-semibold text-white">Working hours</span><br />{c.contact.workingHours}</li>}
          </ul>
        </Col>
        {/* Quick contact: call, WhatsApp, enquiry (numbers from Admin → Content) */}
        <Col i={4} className="col-span-2 md:col-span-3 lg:col-span-1">
          <Title>Quick Contact</Title>
          <div className="mx-auto mt-4 grid max-w-sm grid-cols-3 gap-2.5 md:mx-0 md:flex md:max-w-none md:flex-wrap md:items-start lg:flex-col">
            {phoneHref && (
              <a href={phoneHref} className={ACTION} aria-label="Call us">
                <span className={`${ACTION_ICON} bg-[#FFD772]/15 text-[#FFD772] ring-[#FFD772]/40 group-hover:bg-[#FFD772] group-hover:text-[#6A0710]`}>
                  {/* phone gives a small ring every few seconds */}
                  <motion.span className="grid place-items-center" animate={{ rotate: [0, -14, 14, -10, 10, 0] }} transition={{ duration: 0.7, repeat: Infinity, repeatDelay: 3 }}>
                    <Phone className="h-[18px] w-[18px]" />
                  </motion.span>
                </span>Call
              </a>
            )}
            {waHref && (
              <a href={waHref} target="_blank" rel="noreferrer" className={ACTION} aria-label="Chat on WhatsApp">
                <span className={`${ACTION_ICON} relative bg-[#25D366]/15 text-[#25D366] ring-[#25D366]/40 group-hover:bg-[#25D366] group-hover:text-white`}>
                  <motion.span aria-hidden className="absolute inset-0 rounded-full ring-2 ring-[#25D366]"
                    animate={{ scale: [1, 1.6], opacity: [0.7, 0] }} transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 1.4, ease: 'easeOut' }} />
                  <MessageCircle className="relative h-[18px] w-[18px]" />
                </span>WhatsApp
              </a>
            )}
            <Link to="/contact" className={ACTION} aria-label="Send an enquiry">
              <span className={`${ACTION_ICON} bg-white/15 text-white ring-white/40 group-hover:bg-white group-hover:text-[#6A0710]`}>
                <Send className="h-[18px] w-[18px] transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </span>Enquire
            </Link>
          </div>
        </Col>
      </motion.div>

      {/* centred copyright + note, social icons below; bottom padding on phones keeps it clear of the floating WhatsApp button */}
      <motion.div className="container-x relative flex flex-col items-center gap-1 pb-24 pt-6 text-center text-[13px] text-white/80 md:pb-10"
        initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={VIEW} transition={{ duration: 0.6, delay: 0.5 }}>
        <span aria-hidden className="absolute inset-x-4 top-0 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#FFD772] to-transparent shadow-[0_0_12px_rgba(255,215,114,.6)] sm:inset-x-6 lg:inset-x-8" />
        <p>{c?.footer.copyright?.replace('©', `© ${year}`)}</p>
        {c?.footer.regNote && <p className={`${ACCENT} max-w-2xl`}>{c.footer.regNote}</p>}
        {(socials?.facebook || socials?.instagram || socials?.youtube) && (
          <div className={`mt-4 flex justify-center gap-6 ${ACCENT}`}>
            {socials?.facebook && <a href={socials.facebook} className="transition hover:-translate-y-0.5 hover:text-white" aria-label="Facebook" target="_blank" rel="noreferrer"><Facebook className="h-5 w-5" /></a>}
            {socials?.instagram && <a href={socials.instagram} className="transition hover:-translate-y-0.5 hover:text-white" aria-label="Instagram" target="_blank" rel="noreferrer"><Instagram className="h-5 w-5" /></a>}
            {socials?.youtube && <a href={socials.youtube} className="transition hover:-translate-y-0.5 hover:text-white" aria-label="YouTube" target="_blank" rel="noreferrer"><Youtube className="h-5 w-5" /></a>}
          </div>
        )}
      </motion.div>
    </footer>
    </MotionConfig>
  );
}
