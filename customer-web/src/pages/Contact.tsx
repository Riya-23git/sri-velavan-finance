import { ArrowRight, Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { EnquiryForm } from '../components/calculators/EnquiryForm';
import { LuxHero } from '../components/ui/lux';

export default function Contact() {
  const { site } = useSite();
  const c = site?.content.contact;
  const wa = c?.whatsapp?.replace(/\D/g, '');
  return (
    <>
      <LuxHero oneLine title="Contact Us" subtitle="Call, WhatsApp, email or drop in. Or leave your details and we will call you back." />
      {/* Same gold background and white cards as the Home page's contact section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#FFE9A8] via-[#F7CD5E] to-[#E3AE3A] py-12 sm:py-20">
        <span aria-hidden className="pointer-events-none absolute left-1/2 top-0 h-80 w-[56rem] -translate-x-1/2 rounded-full bg-white/40 blur-3xl" />
        <span aria-hidden className="pointer-events-none absolute -bottom-32 right-0 h-80 w-80 rounded-full bg-[#D71920]/10 blur-3xl" />
        <div className="container-x relative grid gap-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-8">
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:auto-rows-fr lg:grid-cols-1">
            {c && [
              { I: Phone, t: 'Call us', v: c.phone, href: `tel:${c.phone.replace(/\s/g, '')}` },
              ...(c.altPhone ? [{ I: Phone, t: 'Alternate number', v: c.altPhone, href: `tel:${c.altPhone.replace(/\s/g, '')}` }] : []),
              ...(wa ? [{ I: MessageCircle, t: 'WhatsApp', v: `+${wa}`, href: `https://wa.me/${wa}` }] : []),
              { I: Mail, t: 'Email', v: c.email, href: `mailto:${c.email}` },
              { I: MapPin, t: 'Head office', v: c.address, href: c.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.address)}` },
              { I: Clock, t: 'Working hours', v: c.workingHours },
            ].map(({ I, t, v, href }) => {
              const Tag = href ? 'a' : 'div';
              return (
                <Tag key={t} {...(href ? { href, target: href.startsWith('http') ? '_blank' : undefined, rel: href.startsWith('http') ? 'noreferrer' : undefined } : {})}
                  className={`group flex items-center gap-4 rounded-2xl bg-white/80 p-4 shadow-[0_18px_40px_-24px_rgba(122,13,18,.6)] ring-1 ring-white backdrop-blur-sm transition duration-300 ${href ? 'hover:-translate-y-1 hover:bg-white hover:ring-[#9E0A14]/40' : ''}`}>
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gradient-to-b from-[#C8101C] to-[#7A0610] text-[#FFD772] shadow-[0_8px_20px_-8px_rgba(122,6,16,.8)] transition group-hover:scale-105"><I className="h-[18px] w-[18px]" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold uppercase tracking-wide text-[#8A5E08]">{t}</span>
                    <span className="mt-0.5 block font-bold leading-snug text-[#6A0710] [overflow-wrap:anywhere]">{v}</span>
                  </span>
                  {href && <ArrowRight aria-hidden className="h-4 w-4 shrink-0 text-[#9E0A14] transition group-hover:translate-x-1" />}
                </Tag>
              );
            })}
          </div>
          <div className="rounded-3xl bg-white p-5 shadow-[0_24px_50px_-30px_rgba(122,6,16,.7)] ring-1 ring-[#E3AE3A]/60 sm:p-8">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#AB261D] sm:text-3xl">Send us an enquiry</h2>
            <span aria-hidden className="mt-3 block h-1 w-16 rounded-full bg-gradient-to-r from-[#F5C451] to-[#C08A16]" />
            <p className="mb-6 mt-3 text-sm text-brand-ink/70">You will get a reference number to track your enquiry.</p>
            <EnquiryForm type="GENERAL" ctaLabel="Send enquiry" />
          </div>
        </div>
      </section>
    </>
  );
}
