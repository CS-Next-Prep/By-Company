import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '404 — CS-Next ByCompany',
};

export default function NotFound() {
  return (
    <div className="container not-found-page">
      <p className="not-found-code">404</p>
      <h1>Page not found</h1>
      <p>Unlike the edge case you forgot, this page truly does not exist.</p>
      <Link href="/" className="not-found-link">← Retreat to company index</Link>
    </div>
  );
}
