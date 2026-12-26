'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

const REVEAL_SELECTOR = [
  '.featured-section',
  '.letter-index',
  '.company-group',
  '.about-section',
  '.question-company-table',
].join(', ');

export default function ScrollReveal() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const root = document.documentElement;
    const elements = Array.from(document.querySelectorAll<HTMLElement>(REVEAL_SELECTOR));

    if (reduced || typeof IntersectionObserver === 'undefined') {
      root.classList.remove('js-reveal');
      elements.forEach(el => el.classList.add('is-revealed'));
      return;
    }

    root.classList.add('js-reveal');
    const fold = window.innerHeight * 0.96;

    const observer = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.04, rootMargin: '0px 0px -32px 0px' },
    );

    for (const el of elements) {
      if (el.classList.contains('is-revealed')) continue;
      if (el.getBoundingClientRect().top <= fold) {
        el.classList.add('is-revealed');
      } else {
        observer.observe(el);
      }
    }

    return () => {
      observer.disconnect();
    };
  }, [pathname]);

  return null;
}
