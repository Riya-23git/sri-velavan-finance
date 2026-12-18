import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { Header } from './Header';
import { Footer } from './Footer';
import { useSite } from '../../context/SiteContext';
import { PageLoader } from '../ui';

export function Layout() {
  const { pathname, hash } = useLocation();
  const { site } = useSite();
  useEffect(() => {
    if (hash) { setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }), 120); }
    else window.scrollTo({ top: 0 });
  }, [pathname, hash]);
  const wa = site?.content.contact.whatsapp?.replace(/\D/g, '');
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-white focus:p-3">Skip to content</a>
      <Header />
      <main id="main" className="flex-1"><Suspense fallback={<PageLoader />}><Outlet /></Suspense></main>
      <Footer />
      {wa && (
        <a href={`https://wa.me/${wa}?text=${encodeURIComponent('Hello Sri Velavan Finance, I would like to know more about your loans.')}`} target="_blank" rel="noreferrer"
          className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_12px_30px_-10px_rgba(37,211,102,.8)] transition hover:scale-105" aria-label="Chat on WhatsApp">
          <MessageCircle className="h-7 w-7" />
        </a>
      )}
    </div>
  );
}
