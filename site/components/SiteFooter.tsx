'use client';

import { useEffect, useRef } from 'react';
import './SiteFooter.css';

interface Spring {
  x: number;
  v: number;
  g: number;
  k: number;
  z: number;
  eps: number;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const makeSpring = (x: number, k: number, z: number, eps = 0.0005): Spring => ({
  x,
  v: 0,
  g: x,
  k,
  z,
  eps,
});

const stepSpring = (s: Spring, dt: number) => {
  s.v += (-s.k * (s.x - s.g) - 2 * Math.sqrt(s.k) * s.z * s.v) * dt;
  s.x += s.v * dt;
};

export default function SiteFooter() {
  const markRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mark = markRef.current;
    const inner = innerRef.current;
    if (!mark || !inner) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const rise = makeSpring(reduce.matches ? 1 : 0, 95, 0.88);
    let markHeight = 0;
    let raf = 0;
    let last = 0;
    let scrollDirty = true;

    const readProgress = () => {
      const rect = mark.getBoundingClientRect();
      markHeight = rect.height || markHeight;
      const span = Math.max(1, markHeight * 0.92);
      rise.g = reduce.matches ? 1 : clamp((window.innerHeight - rect.top) / span, 0, 1);
      scrollDirty = false;
    };

    const apply = () => {
      const u = clamp(1 - rise.x, 0, 1);
      const y = u * markHeight * 1.04;
      inner.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
    };

    const tick = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;

      if (scrollDirty) readProgress();

      const steps = 4;
      const h = dt / steps;
      let moving = false;

      if (reduce.matches) {
        rise.x = rise.g;
        rise.v = 0;
      } else if (Math.abs(rise.v) < rise.eps && Math.abs(rise.x - rise.g) < rise.eps) {
        rise.x = rise.g;
        rise.v = 0;
      } else {
        moving = true;
        for (let i = 0; i < steps; i++) stepSpring(rise, h);
      }

      apply();
      if (moving || scrollDirty) raf = window.requestAnimationFrame(tick);
    };

    const wake = () => {
      if (!raf) {
        last = performance.now();
        raf = window.requestAnimationFrame(tick);
      }
    };

    const snapNow = () => {
      readProgress();
      rise.x = rise.g;
      rise.v = 0;
      apply();
    };

    const onScroll = () => {
      scrollDirty = true;
      if (reduce.matches) {
        snapNow();
        return;
      }
      wake();
    };

    const resizeObserver = new ResizeObserver(() => {
      scrollDirty = true;
      wake();
    });
    resizeObserver.observe(mark);

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    reduce.addEventListener?.('change', snapNow);

    snapNow();

    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      reduce.removeEventListener?.('change', snapNow);
    };
  }, []);

  return (
    <footer className="site-footer" role="contentinfo">
      <div className="container">
        <div ref={markRef} className="site-footer-mark">
          <div ref={innerRef} className="site-footer-mark-inner">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/footer-logo.svg"
              alt="CS-Next — For the Pursuit of Excellence"
              className="site-footer-mark-img"
              width={2768}
              height={814}
              decoding="async"
            />
          </div>
        </div>
      </div>
    </footer>
  );
}
