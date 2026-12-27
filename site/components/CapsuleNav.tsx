'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  GHOST_SPRING,
  PILL_SPRING,
  aimEdges,
  clamp,
  isTickerActive,
  makeSpring,
  runSpring,
  stopTicker,
  wakeTicker,
  type SpringState,
  type TickerEntry,
} from '@/lib/capsule-spring';

export interface CapsuleNavItem {
  href: string;
  label: string;
  disabled?: boolean;
}

export interface CapsuleNavProps {
  items: readonly CapsuleNavItem[];
  activeIndex: number;
  ariaLabel?: string;
  className?: string;
  light?: boolean;
  isStatic?: boolean;
  hideOnScroll?: boolean;
  compactAt?: number;
  scrollSelector?: string;
  onChange?: (detail: { index: number; link: HTMLAnchorElement }) => void;
}

interface CapsuleApi extends TickerEntry {
  select: (index: number, user?: boolean) => void;
  show: () => void;
  hide: () => void;
  readonly hidden: boolean;
}

interface LinkGeom {
  l: number;
  r: number;
}

export default function CapsuleNav({
  items,
  activeIndex,
  ariaLabel = 'Primary',
  className = '',
  light = true,
  isStatic = false,
  hideOnScroll = true,
  compactAt = 96,
  scrollSelector,
  onChange,
}: CapsuleNavProps) {
  const navRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const ulRef = useRef<HTMLUListElement>(null);
  const ghostRef = useRef<HTMLSpanElement>(null);
  const shadeRef = useRef<HTMLSpanElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);

  const apiRef = useRef<CapsuleApi | null>(null);
  const activeIndexRef = useRef(activeIndex);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const itemsKey = items.map(item => `${item.href}:${item.label}:${item.disabled ? 1 : 0}`).join('|');

  useEffect(() => {
    const nav = navRef.current;
    const bar = barRef.current;
    const track = trackRef.current;
    const ul = ulRef.current;
    const ghost = ghostRef.current;
    const shade = shadeRef.current;
    const pill = pillRef.current;
    if (!nav || !bar || !track || !ul || !ghost || !shade || !pill) return;

    pill.inert = true;

    const links = Array.from(ul.querySelectorAll<HTMLAnchorElement>('.capsule-nav-link'));
    if (links.length === 0) return;

    const isOff = (el: HTMLAnchorElement) => el.getAttribute('aria-disabled') === 'true';

    let G: LinkGeom[] = [];
    let W = 0;
    let H = 0;
    let D = 80;

    const measure = () => {
      W = track.offsetWidth;
      H = track.offsetHeight;
      G = links.map(a => ({ l: a.offsetLeft, r: a.offsetLeft + a.offsetWidth }));
      D = Math.max(0, nav.getBoundingClientRect().top) + bar.offsetHeight + 28;
    };
    measure();

    let active = activeIndexRef.current >= 0 && activeIndexRef.current < links.length
      ? activeIndexRef.current
      : -1;
    const initGeom = active >= 0 ? G[active] : G[0];

    const S: {
      L: SpringState;
      R: SpringState;
      gl: SpringState;
      gr: SpringState;
      go: SpringState;
      ao: SpringState;
      press: SpringState;
      hy: SpringState;
      cp: SpringState;
    } = {
      L: makeSpring(initGeom.l, 560, 36),
      R: makeSpring(initGeom.r, 560, 36),
      gl: makeSpring(initGeom.l, 440, 36),
      gr: makeSpring(initGeom.r, 440, 36),
      go: makeSpring(0, 320, 30, 0.002),
      ao: makeSpring(active >= 0 ? 1 : 0, 320, 30, 0.002),
      press: makeSpring(0, 700, 40, 0.002),
      hy: makeSpring(0, 300, 32, 0.1),
      cp: makeSpring(0, 170, 26, 0.002),
    };

    let hot = -1;
    let pressed = -1;
    let hidden = false;
    let releaseTimer = 0;
    let focusOutTimer = 0;

    const api: CapsuleApi = {
      update(dt: number) {
        let moving = false;
        if (runSpring(S.L, dt)) moving = true;
        if (runSpring(S.R, dt)) moving = true;
        if (runSpring(S.gl, dt)) moving = true;
        if (runSpring(S.gr, dt)) moving = true;
        if (runSpring(S.go, dt)) moving = true;
        if (runSpring(S.ao, dt)) moving = true;
        if (runSpring(S.press, dt)) moving = true;
        if (runSpring(S.hy, dt)) moving = true;
        if (runSpring(S.cp, dt)) moving = true;

        const { L, R, gl, gr, go, ao, press, hy, cp } = S;
        const v = (L.v + R.v) / 2;
        const pp = pressed === active ? press.x : 0;
        const sq = Math.min(H * 0.1, Math.abs(v) * 0.0011) + pp * 1.6;
        const l = L.x + pp * 2;
        const r = R.x - pp * 2;
        const pillOpacity = clamp(ao.x, 0, 1);

        pill.style.clipPath = `inset(${sq.toFixed(2)}px ${(W - r).toFixed(2)}px ${sq.toFixed(2)}px ${l.toFixed(2)}px round 999px)`;
        pill.style.opacity = pillOpacity.toFixed(3);
        shade.style.transform = `translate3d(${l.toFixed(2)}px,0,0) scale(${(Math.max(0, r - l) / 100).toFixed(4)},${(H > 0 ? Math.max(0, 1 - (2 * sq) / H) : 1).toFixed(4)})`;
        shade.style.opacity = pillOpacity.toFixed(3);

        const gp = pressed >= 0 && pressed !== active ? press.x * 1.5 : 0;
        ghost.style.clipPath = `inset(${gp.toFixed(2)}px ${(W - gr.x + gp).toFixed(2)}px ${gp.toFixed(2)}px ${(gl.x + gp).toFixed(2)}px round 999px)`;
        ghost.style.opacity = go.x.toFixed(3);

        const hp = D > 0 ? clamp(hy.x / D, -0.2, 1) : 0;
        const scale = 1 - 0.07 * cp.x - 0.05 * Math.max(0, hp);
        bar.style.transform = Math.abs(hy.x) < 0.05 && Math.abs(scale - 1) < 0.0005
          ? ''
          : `translate3d(0,${(-hy.x).toFixed(2)}px,0) scale(${scale.toFixed(4)})`;
        bar.style.opacity = Math.abs(hp) < 0.001 ? '' : (1 - 0.45 * Math.max(0, hp)).toFixed(3);
        nav.style.setProperty('--c', cp.x.toFixed(3));
        return moving;
      },
      select(i: number, user = false) {
        if (i < 0) {
          active = -1;
          S.ao.g = 0;
          wakeTicker(api);
          return;
        }
        if (i >= links.length || isOff(links[i])) return;
        const wasNone = active < 0;
        const changed = i !== active;
        active = i;
        if (wasNone) {
          S.L.x = S.L.g = G[i].l;
          S.R.x = S.R.g = G[i].r;
          S.L.v = S.R.v = 0;
        } else {
          aimEdges(S.L, S.R, G[i].l, G[i].r, PILL_SPRING[0], PILL_SPRING[1]);
        }
        S.ao.g = 1;
        wakeTicker(api);
        if (changed && user) {
          const detail = { index: i, link: links[i] };
          onChangeRef.current?.(detail);
          nav.dispatchEvent(new CustomEvent('change', { bubbles: true, detail }));
        }
      },
      show() {
        setHidden(false, 0);
      },
      hide() {
        setHidden(true, 0);
      },
      get hidden() {
        return hidden;
      },
    };

    const reMeasure = () => {
      measure();
      if (active >= 0 && G[active]) {
        const a = G[active];
        S.L.g = a.l;
        S.R.g = a.r;
        if (!isTickerActive(api)) {
          S.L.x = a.l;
          S.R.x = a.r;
        }
      }
      if (hot >= 0 && G[hot]) {
        S.gl.g = G[hot].l;
        S.gr.g = G[hot].r;
      }
      if (hidden) S.hy.g = D;
      api.update(0);
      wakeTicker(api);
    };

    const hover = (i: number) => {
      if (i === hot) return;
      hot = i;
      links.forEach((a, j) => a.classList.toggle('is-hot', j === i));
      if (i < 0) {
        S.go.g = 0;
        wakeTicker(api);
        return;
      }
      if (S.go.x < 0.06) {
        S.gl.x = S.gl.g = G[i].l;
        S.gr.x = S.gr.g = G[i].r;
        S.gl.v = S.gr.v = 0;
      } else {
        aimEdges(S.gl, S.gr, G[i].l, G[i].r, GHOST_SPRING[0], GHOST_SPRING[1]);
      }
      S.go.g = 1;
      wakeTicker(api);
    };

    const getLinkIndex = (target: EventTarget | null) => {
      if (!(target instanceof Element)) return -1;
      const anchor = target.closest('.capsule-nav-link');
      return anchor instanceof HTMLAnchorElement ? links.indexOf(anchor) : -1;
    };

    const onPointerOver = (e: PointerEvent) => {
      const i = getLinkIndex(e.target);
      if (i >= 0 && !isOff(links[i])) hover(i);
    };

    const onPointerLeave = () => {
      const hasFocusVisible = track.contains(document.activeElement) && Boolean(track.querySelector(':focus-visible'));
      if (!hasFocusVisible) hover(-1);
    };

    const onPointerDown = (e: PointerEvent) => {
      const i = getLinkIndex(e.target);
      if (i < 0 || isOff(links[i]) || e.button > 0) return;
      pressed = i;
      S.press.g = 1;
      wakeTicker(api);
    };

    const release = () => {
      if (S.press.g === 0 && pressed === -1) return;
      S.press.g = 0;
      wakeTicker(api);
      window.clearTimeout(releaseTimer);
      releaseTimer = window.setTimeout(() => {
        if (S.press.g === 0) pressed = -1;
      }, 400);
    };

    const onClick = (e: MouseEvent) => {
      const i = getLinkIndex(e.target);
      if (i < 0) return;
      if (isOff(links[i])) {
        e.preventDefault();
        return;
      }
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button > 0) return;
      api.select(i, true);
    };

    const onFocusIn = (e: FocusEvent) => {
      const i = getLinkIndex(e.target);
      if (i >= 0 && e.target instanceof Element && e.target.matches(':focus-visible')) {
        hover(i);
      }
      setHidden(false, 0);
    };

    const onFocusOut = () => {
      window.clearTimeout(focusOutTimer);
      focusOutTimer = window.setTimeout(() => {
        if (!ul.contains(document.activeElement)) hover(-1);
      }, 0);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const i = document.activeElement instanceof HTMLAnchorElement ? links.indexOf(document.activeElement) : -1;
      if (i < 0) return;
      const pickMap: Record<string, number> = {
        ArrowRight: 1,
        ArrowLeft: -1,
        Home: -99,
        End: 99,
      };
      const pick = pickMap[e.key];
      if (!pick) return;
      e.preventDefault();
      let j = pick === -99 ? 0 : pick === 99 ? links.length - 1 : i + pick;
      const n = links.length;
      while (j >= 0 && j < n && isOff(links[j])) j += Math.sign(pick);
      if (j >= 0 && j < n) links[j].focus();
    };

    const scroller = nav.dataset.scroll ? document.querySelector(nav.dataset.scroll) : null;
    const getY = () => (scroller ? scroller.scrollTop : window.scrollY || document.documentElement.scrollTop);
    let lastY = getY();
    let lastT = performance.now();
    let vel = 0;
    let acc = 0;

    function setHidden(h: boolean, v: number) {
      if (h === hidden) return;
      hidden = h;
      S.hy.g = h ? D : 0;
      S.hy.k = h ? 300 : 360;
      S.hy.c = h ? 32 : 27;
      S.hy.v += clamp(v * 0.7, -2600, 2600);
      wakeTicker(api);
      nav?.dispatchEvent(new CustomEvent('capsulevisibility', { bubbles: true, detail: { hidden: h } }));
    }

    const onScroll = () => {
      const y = getY();
      const now = performance.now();
      const dy = y - lastY;
      const dtm = Math.max(8, now - lastT);
      vel = vel * 0.5 + (dy / dtm) * 1000 * 0.5;
      lastY = y;
      lastT = now;
      const at = Number.parseFloat(nav.dataset.compactAt ?? '96');
      const nextCp = at > 0 && y > at ? 1 : 0;
      const cpChanged = nextCp !== S.cp.g;
      S.cp.g = nextCp;
      if (nav.dataset.hide === 'off' || y <= Math.max(8, at * 0.5)) {
        acc = 0;
        if (hidden) setHidden(false, 0);
      } else if (dy) {
        if (Math.sign(dy) !== Math.sign(acc)) acc = 0;
        acc += dy;
        if (acc > 14) setHidden(true, vel);
        else if (acc < -6) setHidden(false, vel);
      }
      if (cpChanged || nav.dataset.hide !== 'off') wakeTicker(api);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (hidden && e.pointerType === 'mouse' && e.clientY < 28) {
        acc = 0;
        setHidden(false, 0);
      }
    };

    const scrollTarget: Window | Element = scroller || window;
    track.addEventListener('pointerover', onPointerOver);
    track.addEventListener('pointerleave', onPointerLeave);
    track.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    window.addEventListener('resize', reMeasure, { passive: true });
    ul.addEventListener('click', onClick);
    ul.addEventListener('focusin', onFocusIn);
    ul.addEventListener('focusout', onFocusOut);
    ul.addEventListener('keydown', onKeyDown);
    scrollTarget.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const mutationObserver = new MutationObserver(() => {
      if (nav.dataset.hide === 'off') setHidden(false, 0);
    });
    mutationObserver.observe(nav, { attributes: true, attributeFilter: ['data-hide'] });

    const resizeObserver = new ResizeObserver(reMeasure);
    resizeObserver.observe(ul);
    resizeObserver.observe(bar);

    apiRef.current = api;
    api.update(0);
    onScroll();

    return () => {
      apiRef.current = null;
      stopTicker(api);
      window.clearTimeout(releaseTimer);
      window.clearTimeout(focusOutTimer);
      track.removeEventListener('pointerover', onPointerOver);
      track.removeEventListener('pointerleave', onPointerLeave);
      track.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
      window.removeEventListener('resize', reMeasure);
      ul.removeEventListener('click', onClick);
      ul.removeEventListener('focusin', onFocusIn);
      ul.removeEventListener('focusout', onFocusOut);
      ul.removeEventListener('keydown', onKeyDown);
      scrollTarget.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onPointerMove);
      mutationObserver.disconnect();
      resizeObserver.disconnect();
    };
  }, [itemsKey, scrollSelector]);

  useEffect(() => {
    apiRef.current?.select(activeIndex, false);
  }, [activeIndex]);

  const classes = [
    'capsule-nav',
    light ? 'capsule-nav--light' : '',
    isStatic ? 'capsule-nav--static' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <nav
      ref={navRef}
      className={classes}
      aria-label={ariaLabel}
      data-hide={hideOnScroll ? 'on' : 'off'}
      data-compact-at={String(compactAt)}
      data-scroll={scrollSelector || undefined}
    >
      <div ref={barRef} className="capsule-nav-bar">
        <div ref={trackRef} className="capsule-nav-track">
          <span ref={ghostRef} className="capsule-nav-ghost" aria-hidden="true" />
          <span ref={shadeRef} className="capsule-nav-shade" aria-hidden="true" />
          <ul ref={ulRef} className="capsule-nav-list">
            {items.map((item, idx) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="capsule-nav-link"
                  aria-current={idx === activeIndex ? 'page' : undefined}
                  aria-disabled={item.disabled ? 'true' : undefined}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <span ref={pillRef} className="capsule-nav-pill" aria-hidden="true">
            <ul className="capsule-nav-list">
              {items.map(item => (
                <li key={item.href}>
                  <span className="capsule-nav-link">{item.label}</span>
                </li>
              ))}
            </ul>
          </span>
        </div>
      </div>
    </nav>
  );
}
