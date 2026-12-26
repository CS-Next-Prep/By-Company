'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';

const emptySubscribe = () => () => {};

interface HeroCursorProps {
  targetSelector: string;
}

interface CursorConfig {
  size: number;
  grow: number;
  k: number;
  z: number;
  pull: number;
  stretch: number;
}

export default function HeroCursor({ targetSelector }: HeroCursorProps) {
  const [cursorEl, setCursorEl] = useState<HTMLDivElement | null>(null);
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  useEffect(() => {
    if (!cursorEl) return;
    const disc = cursorEl.querySelector<HTMLElement>('.hero-cursor-disc');
    if (!disc) return;

    const root = document.documentElement;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

    let cfg: CursorConfig = {
      size: 30,
      grow: 110,
      k: 910,
      z: 0.74,
      pull: 0.22,
      stretch: 0.5,
    };

    const P = { x: 0, y: 0, vx: 0, vy: 0 };
    const S = { s: 0, v: 0 };
    let px = 0;
    let py = 0;
    let shown = false;
    let pressed = false;
    let raf = 0;
    let last = 0;
    let cur: HTMLElement | null = null;
    let rect: DOMRect | null = null;
    let mode: 'dot' | 'grow' | 'none' = 'dot';
    let growPx = 0;
    let cleanupEnabled: (() => void) | null = null;

    const read = () => {
      const cs = getComputedStyle(cursorEl);
      const n = (key: string, fallback: number) => {
        const v = Number.parseFloat(cs.getPropertyValue(key));
        return Number.isNaN(v) ? fallback : v;
      };
      cfg = {
        size: n('--hero-cursor-size', 30),
        grow: n('--hero-cursor-grow', 110),
        k: Math.max(20, n('--hero-cursor-stiffness', 910)),
        z: Math.max(0.1, n('--hero-cursor-damping', 0.74)),
        pull: n('--hero-cursor-pull', 0.22),
        stretch: n('--hero-cursor-stretch', 0.5),
      };
      kick();
    };

    const step = (o: typeof P, axis: 'x' | 'y', target: number, k: number, z: number, dt: number) => {
      const c = 2 * Math.sqrt(k) * z;
      const vKey = axis === 'x' ? 'vx' : 'vy';
      o[vKey] += (k * (target - o[axis]) - c * o[vKey]) * dt;
      o[axis] += o[vKey] * dt;
    };

    const spring1 = (o: typeof S, target: number, k: number, z: number, dt: number) => {
      const c = 2 * Math.sqrt(k) * z;
      o.v += (k * (target - o.s) - c * o.v) * dt;
      o.s += o.v * dt;
    };

    const measure = () => {
      rect = cur ? cur.getBoundingClientRect() : null;
    };

    const setActiveTarget = (next: HTMLElement | null) => {
      if (next === cur) return;
      if (cur) cur.classList.remove('hero-cursor-live');
      cur = next;
      if (cur) cur.classList.add('hero-cursor-live');
      const kind = cur?.getAttribute('data-hero-cursor') ?? '';
      mode = !cur ? 'dot' : kind === 'none' ? 'none' : 'grow';
      growPx = cur ? Number.parseFloat(cur.getAttribute('data-hero-cursor-size') ?? '') || 0 : 0;
      measure();
    };

    const show = (on: boolean) => {
      if (on === shown) return;
      shown = on;
      cursorEl.classList.toggle('is-on', on);
      kick();
    };

    const frame = (now: number) => {
      raf = 0;
      const dt = Math.min(1 / 30, (now - last) / 1000 || 1 / 60);
      last = now;
      const rm = reduce.matches;

      let tx = px;
      let ty = py;
      let ts = cfg.size / cfg.grow;

      if (mode === 'grow' && rect) {
        const g = growPx || cfg.grow;
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const lim = g * 0.32;
        tx = px + Math.max(-lim, Math.min(lim, (cx - px) * cfg.pull));
        ty = py + Math.max(-lim, Math.min(lim, (cy - py) * cfg.pull * 1.6));
        ts = g / cfg.grow;
      } else if (mode === 'none') {
        ts = 0;
      }
      if (pressed) {
        ts *= mode === 'grow' ? 0.82 : 0.6;
      }
      if (!shown) {
        ts = 0;
      }

      const k = rm ? 2000 : cfg.k;
      const z = rm ? 1 : cfg.z;
      for (let i = 0; i < 2; i++) {
        const h = dt / 2;
        if (rm) {
          P.x = tx;
          P.y = ty;
          P.vx = 0;
          P.vy = 0;
        } else {
          step(P, 'x', tx, k, z, h);
          step(P, 'y', ty, k, z, h);
        }
        spring1(S, ts, rm ? 900 : 340, rm ? 1 : 0.58, h);
      }

      const s = Math.max(0, S.s);
      const speed = Math.hypot(P.vx, P.vy);
      const big = Math.min(1, Math.max(0, (s * cfg.grow - cfg.size) / Math.max(1, cfg.grow - cfg.size)));
      const st = rm ? 0 : Math.min(0.6, speed / 2600) * cfg.stretch * (1 - 0.7 * big);
      const angle = Math.atan2(P.vy, P.vx);

      cursorEl.style.transform = `translate3d(${P.x.toFixed(2)}px, ${P.y.toFixed(2)}px, 0)`;
      disc.style.transform = `rotate(${angle.toFixed(4)}rad) scale(${(s * (1 + st)).toFixed(4)}, ${(s * (1 - st * 0.55)).toFixed(4)})`;

      const settled =
        Math.abs(tx - P.x) < 0.05 &&
        Math.abs(ty - P.y) < 0.05 &&
        speed < 0.5 &&
        Math.abs(ts - S.s) < 0.001 &&
        Math.abs(S.v) < 0.01;

      if (!settled) raf = window.requestAnimationFrame(frame);
    };

    function kick() {
      if (!raf && fine.matches) {
        last = performance.now();
        raf = window.requestAnimationFrame(frame);
      }
    }

    const resolve = (target: EventTarget | null) => {
      const hit = target instanceof Element ? target.closest(targetSelector) : null;
      const el = hit instanceof HTMLElement ? hit : null;
      if (!el) {
        setActiveTarget(null);
        show(false);
        return;
      }
      if (!shown) {
        P.x = px;
        P.y = py;
        P.vx = 0;
        P.vy = 0;
        S.s = cfg.size / cfg.grow;
        S.v = 0;
      }
      setActiveTarget(el);
      show(true);
      kick();
    };

    const hideTouch = () => {
      setActiveTarget(null);
      show(false);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        hideTouch();
        return;
      }
      px = e.clientX;
      py = e.clientY;
      resolve(e.target);
    };

    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        hideTouch();
        return;
      }
      if (e.button === 0 && shown) {
        pressed = true;
        kick();
      }
    };

    const onUp = () => {
      if (pressed) {
        pressed = false;
        kick();
      }
    };

    const onScroll = () => {
      if (!shown) return;
      resolve(document.elementFromPoint(px, py));
      if (cur) measure();
      kick();
    };

    const onResize = () => {
      measure();
      kick();
    };

    const onHide = () => {
      pressed = false;
      setActiveTarget(null);
      show(false);
    };

    const onVisibility = () => {
      if (document.hidden) onHide();
    };

    const enable = () => {
      read();
      window.addEventListener('pointermove', onMove, { passive: true });
      window.addEventListener('pointerdown', onDown, { passive: true });
      window.addEventListener('pointerup', onUp, { passive: true });
      window.addEventListener('pointercancel', onUp, { passive: true });
      window.addEventListener('scroll', onScroll, { passive: true, capture: true });
      window.addEventListener('resize', onResize, { passive: true });
      window.addEventListener('blur', onHide);
      root.addEventListener('mouseleave', onHide);
      document.addEventListener('visibilitychange', onVisibility);

      const mo = new MutationObserver(read);
      mo.observe(root, { attributes: true, attributeFilter: ['style', 'class'] });
      reduce.addEventListener?.('change', kick);

      cleanupEnabled = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        window.removeEventListener('scroll', onScroll, true);
        window.removeEventListener('resize', onResize);
        window.removeEventListener('blur', onHide);
        root.removeEventListener('mouseleave', onHide);
        document.removeEventListener('visibilitychange', onVisibility);
        mo.disconnect();
        reduce.removeEventListener?.('change', kick);
      };
    };

    const onFineChange = () => {
      if (fine.matches && !cleanupEnabled) enable();
      else if (!fine.matches) hideTouch();
    };

    if (fine.matches) enable();
    fine.addEventListener?.('change', onFineChange);

    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      if (cur) cur.classList.remove('hero-cursor-live');
      cleanupEnabled?.();
      fine.removeEventListener?.('change', onFineChange);
    };
  }, [cursorEl, targetSelector]);

  if (!mounted || typeof document === 'undefined') return null;

  return createPortal(
    <div ref={setCursorEl} className="hero-cursor" aria-hidden="true">
      <i className="hero-cursor-disc" />
    </div>,
    document.body,
  );
}
