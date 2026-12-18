import { lazy, Suspense, useMemo, useState } from 'react';
import { ChevronDown, Clock, MapPin, Navigation, Phone, Search } from 'lucide-react';
import { useBranchList } from '../components/calculators/EnquiryForm';
import { Alert, PageLoader } from '../components/ui';
import { ARROW_GOLD, BG_CREAM, CARD, CTA, CTA_RED, CTA_WHITE, HOVER_FILL, LuxHero, SHINE } from '../components/ui/lux';
import type { Branch } from '../lib/types';

const BranchMap = lazy(() => import('../components/BranchMap'));
const FIELD = 'h-12 w-full rounded-full bg-white pl-12 text-base font-medium text-brand-ink outline-none ring-1 ring-[#E9C46A] transition placeholder:font-normal placeholder:text-brand-ink/50 hover:ring-[#E3AE3A] focus:ring-2 focus:ring-[#9E0A14] sm:text-[15px]';
const FIELD_ICON = 'pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#B8801E]';
const directions = (b: Branch) => b.latitude != null ? `https://www.google.com/maps/dir/?api=1&destination=${b.latitude},${b.longitude}` : b.mapUrl ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${b.name} ${b.address} ${b.pincode}`)}`;

export default function Branches() {
  const { branches, loaded, error } = useBranchList();
  const [q, setQ] = useState('');
  const [district, setDistrict] = useState('');
  const [focus, setFocus] = useState<Branch | null>(null);
  const districts = useMemo(() => [...new Set(branches.map((b) => b.district))].sort(), [branches]);
  const list = branches.filter((b) => (!district || b.district === district) &&
    (!q || `${b.name} ${b.address} ${b.district} ${b.pincode}`.toLowerCase().includes(q.toLowerCase())));
  return (
    <>
      <LuxHero oneLine title="Our Branches" subtitle="Walk into a branch near you for gold loans, vehicle finance and friendly advice." />
      <section className={`${BG_CREAM} py-10 sm:py-16`}>
        <div className="container-x">
          <div className="mx-auto flex max-w-4xl flex-col gap-3 sm:flex-row">
            <label className="relative flex-1">
              <span className="sr-only">Search branches</span>
              <Search className={FIELD_ICON} />
              <input className={`${FIELD} pr-5`} placeholder="Search by town, area or pincode" value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
            <label className="relative sm:w-64">
              <MapPin className={FIELD_ICON} />
              <select className={`${FIELD} appearance-none pr-11`} value={district} onChange={(e) => setDistrict(e.target.value)} aria-label="Filter by district">
              <option value="">All districts</option>{districts.map((d) => <option key={d}>{d}</option>)}
              </select>
              <ChevronDown aria-hidden className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9E0A14]" />
            </label>
          </div>
          <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.1fr]">
            <div className="order-2 space-y-4 lg:order-1 lg:max-h-[640px] lg:overflow-y-auto lg:p-1 lg:pr-3 [scrollbar-color:#E3AE3A_transparent] [scrollbar-width:thin]">
              {!loaded && <PageLoader />}
              {loaded && error && <Alert>{error}</Alert>}
              {loaded && !error && !branches.length && <p className="rounded-2xl bg-white p-6 text-center ring-1 ring-[#E9C46A]/70 text-brand-ink/65">Branch details will be available here soon. Please call us for help.</p>}
              {branches.length > 0 && !list.length && <p className="rounded-2xl bg-white p-6 text-center ring-1 ring-[#E9C46A]/70 text-brand-ink/65">No branches match your search. Try another town or clear the filter.</p>}
              {list.map((b, i) => (
                <article key={b.id} className={`${CARD} overflow-hidden transition ${focus?.id === b.id ? 'ring-[3px] !ring-[#E3AE3A]' : ''}`}>
                  <div className="flex flex-col sm:flex-row">
                    {b.photos[0] && <img src={b.photos[0]} alt={`${b.name} photo`} className="h-40 w-full object-cover sm:h-auto sm:w-40" loading="lazy" />}
                    <div className="flex-1 p-5">
                      <div className="flex items-center gap-3">
                        <span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gradient-to-b from-[#D71920] to-[#9E0A14] text-base font-extrabold text-white ring-4 ring-[#FFF1CC]">{String(i + 1).padStart(2, '0')}</span>
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9A6A0C]">{b.district}</p>
                          <button className="text-left" onClick={() => setFocus(b)}><h2 className="text-lg font-extrabold leading-snug text-[#AB261D] hover:text-[#D71920]">{b.name}</h2></button>
                        </div>
                      </div>
                      <p className="mt-3 flex gap-2 text-sm text-brand-ink/70"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#B8801E]" />{b.address}, {b.district}, {b.state} – {b.pincode}</p>
                      {b.workingHours && <p className="mt-1.5 flex gap-2 text-sm text-brand-ink/70"><Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#B8801E]" />{b.workingHours}</p>}
                      <p className="mt-1.5 flex gap-2 text-sm text-brand-ink/70"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#B8801E]" />{b.phone}</p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <a href={directions(b)} target="_blank" rel="noreferrer" className={`${CTA} ${CTA_RED}`}>
                          <span aria-hidden className={SHINE} /><span className="relative">Get Directions</span><span className={ARROW_GOLD}><Navigation className="h-4 w-4" /></span>
                        </a>
                        <a href={`tel:${b.phone.replace(/\s/g, '')}`} className={`${CTA} ${CTA_WHITE} h-12 !px-5`}>
                          <span aria-hidden className={HOVER_FILL + ' from-[#D71920] to-[#7A0610]'} /><Phone className="relative h-4 w-4" /><span className="relative">Contact Branch</span>
                        </a>
                        <button onClick={() => setFocus(b)} className="h-12 rounded-full px-3 text-sm font-bold text-[#9E0A14] underline decoration-[#E3AE3A] decoration-2 underline-offset-4 transition hover:text-[#D71920]">Show on map</button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
            <div className="order-1 h-[360px] overflow-hidden rounded-3xl shadow-[0_24px_50px_-30px_rgba(122,6,16,.45)] ring-2 ring-[#E9C46A] lg:sticky lg:top-24 lg:order-2 lg:h-[640px]">
              <Suspense fallback={<PageLoader />}>{branches.length > 0 && <BranchMap branches={list} focus={focus} onSelect={setFocus} />}</Suspense>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
