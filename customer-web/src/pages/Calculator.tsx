import { useSearchParams } from 'react-router-dom';
import { Car, Gem } from 'lucide-react';
import { AutoCalculator } from '../components/calculators/AutoCalculator';
import { GoldCalculator } from '../components/calculators/GoldCalculator';
import { useAutoCategories, useGoldTypes } from '../lib/useProducts';
import { Alert, PageLoader } from '../components/ui';
import { LuxHero } from '../components/ui/lux';

export default function Calculator() {
  const [sp, setSp] = useSearchParams();
  const tab = sp.get('type') === 'gold' ? 'gold' : 'auto';
  const auto = useAutoCategories(); const gold = useGoldTypes();
  return (
    <>
      <LuxHero oneLine title="Loan Calculator" subtitle="Estimate your vehicle loan EMI or gold loan eligibility using our latest published rates." />
      <section className="bg-gradient-to-b from-brand-sand via-[#FFFBF2] to-brand-blush py-12 sm:py-20">
        <div className="container-x">
          <div className="mb-8 flex justify-center">
            <div className="inline-grid w-full max-w-md grid-cols-2 gap-1.5 rounded-full bg-white p-1.5 shadow-[0_14px_30px_-20px_rgba(122,6,16,.6)] ring-1 ring-[#E9C46A]/80" role="tablist">
              {[['auto', 'Auto finance EMI', Car], ['gold', 'Gold / silver loan', Gem]].map(([k, l, I]) => {
                const Icon = I as typeof Car;
                const on = tab === k;
                return (
                  <button key={k as string} type="button" role="tab" aria-selected={on} onClick={() => setSp(k === 'gold' ? { type: 'gold' } : {})}
                    className={`flex items-center justify-center gap-2 whitespace-nowrap rounded-full px-3 py-2.5 text-[13px] font-bold transition duration-300 sm:px-5 sm:text-sm ${on
                      ? k === 'gold'
                        ? 'bg-gradient-to-b from-[#FFE9A8] via-[#F7CD62] to-[#E7AE36] text-[#4A070B] shadow-[0_10px_22px_-12px_rgba(185,120,20,.9)] ring-1 ring-[#B8801E]/50'
                        : 'bg-gradient-to-b from-[#D0141E] via-[#A90B16] to-[#7A0610] text-white shadow-[0_10px_22px_-12px_rgba(122,6,16,.9)] ring-1 ring-[#F5C451]/80'
                      : 'text-[#7A0610]/70 hover:bg-[#FFF6E6] hover:text-[#7A0610]'}`}>
                    <Icon className="h-4 w-4 shrink-0" />{l as string}
                  </button>
                );
              })}
            </div>
          </div>
          {tab === 'auto'
            ? auto.error ? <Alert>{auto.error}</Alert> : auto.data ? <AutoCalculator categories={auto.data} /> : <PageLoader />
            : gold.error ? <Alert>{gold.error}</Alert> : gold.data ? <GoldCalculator loanTypes={gold.data} /> : <PageLoader />}
        </div>
      </section>
    </>
  );
}
