import { useParams, Navigate } from 'react-router-dom';
import { PageHero } from '../components/layout/PageHero';
import { useSite } from '../context/SiteContext';
import { PageLoader } from '../components/ui';

export default function Policy() {
  const { kind } = useParams();
  const { site } = useSite();
  if (kind !== 'privacy' && kind !== 'terms') return <Navigate to="/" replace />;
  if (!site) return <PageLoader />;
  const title = kind === 'privacy' ? 'Privacy Policy' : 'Terms of Use';
  return (
    <>
      <PageHero title={title} />
      <section className="py-14"><div className="container-x max-w-3xl whitespace-pre-line text-lg leading-relaxed text-brand-ink/75">{site.content.policies[kind]}</div></section>
    </>
  );
}
