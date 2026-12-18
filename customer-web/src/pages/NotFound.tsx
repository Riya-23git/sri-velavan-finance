import { Link } from 'react-router-dom';
export default function NotFound() {
  return (
    <section className="py-24 text-center"><div className="container-x">
      <p className="font-display text-8xl font-extrabold text-brand-red">404</p>
      <h1 className="mt-4 text-3xl font-extrabold">This page does not exist</h1>
      <p className="mt-2 text-brand-ink/60">The link may be old or mistyped.</p>
      <Link to="/" className="btn-red mt-8">Go to home page</Link>
    </div></section>
  );
}
