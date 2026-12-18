import { useEffect, useRef } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { CATEGORY_LABEL, dateTime } from '../lib/format';
import { ARROW_GOLD, BG_MAROON, CTA, CTA_RED, GOLD_LINE, HOVER_FILL, SHINE } from './ui/lux';

export type SentEnquiry = { category: string; submittedAt: string; message: string; branch?: string };

/** Alert shown over the page once an enquiry has been saved */
export function EnquirySent({ sent, onClose }: { sent: SentEnquiry; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
    // The page behind must not scroll while the alert is open
    const before = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => { document.documentElement.style.overflow = before; };
  }, []);
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current.close(); }} aria-labelledby="sent-title" aria-describedby="sent-text"
      className="m-auto w-[calc(100%-2rem)] max-w-md overflow-hidden rounded-[28px] bg-white p-0 text-center shadow-[0_40px_80px_-20px_rgba(60,4,8,.7)] ring-1 ring-[#E9C46A] backdrop:bg-[#2A0306]/70 backdrop:backdrop-blur-sm">
      <div className={`relative overflow-hidden ${BG_MAROON} px-6 pb-7 pt-8 text-white`}>
        <div aria-hidden className="vel-pattern pointer-events-none absolute inset-0 opacity-50" />
        <span aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full bg-[#F5C451]/25 blur-3xl" />
        <span aria-hidden className={`${GOLD_LINE} bottom-0`} />
        <span className="relative mx-auto grid h-16 w-16 place-items-center rounded-full bg-gradient-to-b from-[#FFE9A8] to-[#E3AE3A] text-[#7A0610] shadow-[0_0_0_8px_rgba(245,196,81,.18)]"><Check className="h-9 w-9" strokeWidth={3} /></span>
        <h2 id="sent-title" className="gold-text relative mt-5 font-display text-2xl font-extrabold sm:text-3xl">Enquiry submitted</h2>
        <p id="sent-text" className="relative mx-auto mt-2 max-w-xs text-[15px] leading-relaxed text-white/90">{sent.message}</p>
      </div>
      <div className="bg-gradient-to-b from-[#FFFCF5] to-[#FFF6E6] px-6 pb-6 pt-5">
        <dl className="space-y-2.5 text-left text-sm">
          {[['Loan type', CATEGORY_LABEL[sent.category] ?? sent.category], ['Branch', sent.branch ?? '—'], ['Submitted', dateTime(sent.submittedAt)]].map(([k, v]) => (
            <div key={k} className="flex items-baseline justify-between gap-4 border-b border-[#E9C46A]/50 pb-2.5">
              <dt className="shrink-0 text-brand-ink/65">{k}</dt><dd className="text-right font-bold text-brand-ink">{v}</dd>
            </div>
          ))}
        </dl>
        <button type="button" autoFocus onClick={() => ref.current?.close()} className={`${CTA} ${CTA_RED} mt-5 w-full justify-between hover:text-[#4A070B]`}>
          <span aria-hidden className={HOVER_FILL + ' from-[#FFE9A8] to-[#E7AE36]'} />
          <span aria-hidden className={SHINE} />
          <span className="relative">OK</span>
          <span className={ARROW_GOLD}><ArrowRight className="h-4 w-4" /></span>
        </button>
      </div>
    </dialog>
  );
}
