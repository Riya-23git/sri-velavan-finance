import { useState } from 'react';
import { Car, ChevronDown, Gem, MessageSquareText } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import type { AutoResult, CustomerEnquiry, GoldResult } from '../lib/types';
import { CATEGORY_LABEL, STATUS_LABEL, date, dateTime, inr } from '../lib/format';
import { StatusPill } from './ui';
import { Breakdown } from './calculators/shared';

const FLOW = ['SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'COMPLETED'];

/** One loan enquiry with its status, reply from the team and calculation */
export function EnquiryCard({ e, startOpen = false }: { e: CustomerEnquiry; startOpen?: boolean }) {
  const [open, setOpen] = useState(startOpen);
  const calc = e.calculation;
  const rejected = e.status === 'REJECTED';
  const idx = Math.max(FLOW.indexOf(e.status), ['MORE_INFO_REQUESTED', 'CONTACT_CUSTOMER'].includes(e.status) ? 1 : 0);
  return (
    <article className="card overflow-hidden">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full flex-wrap items-center gap-4 p-5 text-left sm:flex-nowrap">
        <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${e.type === 'GOLD' ? 'bg-brand-sand text-brand-gold' : 'bg-brand-blush text-brand-red'}`}>
          {e.type === 'GOLD' ? <Gem /> : e.type === 'AUTO' ? <Car /> : <MessageSquareText />}
        </span>
        <div className="min-w-[70%] flex-1 sm:min-w-0">
          <p className="font-bold">{CATEGORY_LABEL[e.category] ?? e.category}</p>
          <p className="text-sm text-brand-ink/55">{e.referenceNo}, {date(e.createdAt)}</p>
        </div>
        {e.requestedAmount != null && <p className="font-display text-xl font-extrabold">{inr(e.requestedAmount)}</p>}
        <StatusPill status={e.status} label={STATUS_LABEL[e.status] ?? e.status} />
        <ChevronDown className={`h-5 w-5 shrink-0 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
            <div className="space-y-5 border-t border-brand-ink/5 p-5">
              {!rejected && (
                <ol className="grid grid-cols-4 gap-2" aria-label="Progress">
                  {['Submitted', 'Under review', 'Approved', 'Completed'].map((l, i) => (
                    <li key={l} className="text-center text-xs font-semibold">
                      <div className={`mb-2 h-1.5 rounded-full ${i <= idx ? 'bg-brand-red' : 'bg-brand-ink/10'}`} />
                      <span className={i <= idx ? 'text-brand-ink' : 'text-brand-ink/40'}>{l}</span>
                    </li>
                  ))}
                </ol>
              )}
              {e.adminResponse && (
                <div className="rounded-2xl bg-brand-sand p-4">
                  <p className="text-xs font-bold text-brand-ink/55">Message from Sri Velavan Finance</p>
                  <p className="mt-1 text-sm">{e.adminResponse}</p>
                </div>
              )}
              <dl className="grid gap-3 text-sm sm:grid-cols-3">
                <div><dt className="text-brand-ink/55">Branch</dt><dd className="font-semibold">{e.branch ? `${e.branch.name} (${e.branch.phone})` : '—'}</dd></div>
                <div><dt className="text-brand-ink/55">Last updated</dt><dd className="font-semibold">{dateTime(e.updatedAt)}</dd></div>
                {e.approvedAmount != null && <div><dt className="text-brand-ink/55">Approved amount</dt><dd className="font-semibold text-emerald-700">{inr(e.approvedAmount)}</dd></div>}
              </dl>
              {calc && 'monthlyEmi' in calc && (
                <p className="text-sm text-brand-ink/70">Calculated EMI {inr(Math.round((calc as AutoResult).monthlyEmi))} for {(calc as AutoResult).tenureMonths} months.</p>
              )}
              {calc && 'eligibleLoanAmount' in calc && (
                <p className="text-sm text-brand-ink/70">Estimated at {inr((calc as GoldResult).ratePerGram)}/g on {dateTime((calc as GoldResult).rateEffectiveAt)}.</p>
              )}
              {calc?.steps && <Breakdown steps={calc.steps} />}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </article>
  );
}
