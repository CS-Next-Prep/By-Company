'use client';

import { useEffect, useRef } from 'react';
import {
  PILL_SPRING,
  aimEdges,
  makeSpring,
  runSpring,
  stopTicker,
  wakeTicker,
  type TickerEntry,
} from '@/lib/capsule-spring';

type CapsuleActionVariant = 'ink' | 'gold';

interface BaseProps {
  variant: CapsuleActionVariant;
  className?: string;
  title?: string;
  ariaLabel?: string;
  children: React.ReactNode;
}

interface LinkProps extends BaseProps {
  href: string;
  target?: string;
  rel?: string;
  onClick?: React.MouseEventHandler<HTMLAnchorElement>;
  onTouchEnd?: React.TouchEventHandler<HTMLAnchorElement>;
  disabled?: never;
  type?: never;
  ariaBusy?: never;
}

interface ButtonProps extends BaseProps {
  href?: undefined;
  target?: never;
  rel?: never;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  ariaBusy?: boolean;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  onTouchEnd?: React.TouchEventHandler<HTMLButtonElement>;
}

export type CapsuleActionProps = LinkProps | ButtonProps;

export default function CapsuleAction(props: CapsuleActionProps) {
  const { variant, className = '', title, ariaLabel, children } = props;
  const disabled = 'disabled' in props ? Boolean(props.disabled) : false;

  const hostRef = useRef<HTMLButtonElement | HTMLAnchorElement | null>(null);
  const shadeRef = useRef<HTMLSpanElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const disabledRef = useRef(disabled);
  const collapseRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    disabledRef.current = disabled;
    if (disabled) collapseRef.current?.();
  }, [disabled]);

  useEffect(() => {
    const el = hostRef.current;
    const shade = shadeRef.current;
    const pill = pillRef.current;
    if (!el || !shade || !pill) return;

    pill.inert = true;

    let W = el.offsetWidth;
    let H = el.offsetHeight;
    let hovered = false;

    const S = {
      L: makeSpring(0, 560, 36),
      R: makeSpring(0, 560, 36),
      press: makeSpring(0, 700, 40, 0.002),
    };

    const measure = () => {
      W = el.offsetWidth;
      H = el.offsetHeight;
    };

    const entry: TickerEntry = {
      update(dt: number) {
        let moving = false;
        if (runSpring(S.L, dt)) moving = true;
        if (runSpring(S.R, dt)) moving = true;
        if (runSpring(S.press, dt)) moving = true;

        const { L, R, press } = S;
        const v = (L.v + R.v) / 2;
        const sq = Math.min(H * 0.12, Math.abs(v) * 0.001) + press.x * 1.1;
        const l = Math.max(0, L.x + press.x * 1.5);
        const r = Math.min(W, R.x - press.x * 1.5);
        const span = Math.max(0, r - l);
        const scaleX = 1 - press.x * 0.025;
        const scaleY = 1 - press.x * 0.04;

        pill.style.clipPath = `inset(${sq.toFixed(2)}px ${(W - r).toFixed(2)}px ${sq.toFixed(2)}px ${l.toFixed(2)}px round 999px)`;
        shade.style.transform = `translate3d(${l.toFixed(2)}px,0,0) scale(${(span / 100).toFixed(4)},${(H > 0 ? Math.max(0, 1 - (2 * sq) / H) : 1).toFixed(4)})`;
        shade.style.opacity = span > 1 ? Math.min(1, span / Math.max(1, W * 0.4)).toFixed(3) : '0';
        el.style.transform = press.x > 0.001 ? `scale(${scaleX.toFixed(4)},${scaleY.toFixed(4)})` : '';

        return moving;
      },
    };

    const reMeasure = () => {
      measure();
      if (hovered && !disabledRef.current) {
        S.L.g = 0;
        S.R.g = W;
      }
      entry.update(0);
      wakeTicker(entry);
    };

    const enterFrom = (edgeX: number) => {
      if (disabledRef.current) return;
      hovered = true;
      measure();
      if (S.R.x - S.L.x < 1) {
        S.L.x = S.L.g = edgeX;
        S.R.x = S.R.g = edgeX;
        S.L.v = S.R.v = 0;
      }
      aimEdges(S.L, S.R, 0, W, PILL_SPRING[0], PILL_SPRING[1]);
      wakeTicker(entry);
    };

    const exitTo = (edgeX: number) => {
      hovered = false;
      aimEdges(S.L, S.R, edgeX, edgeX, PILL_SPRING[0], PILL_SPRING[1]);
      wakeTicker(entry);
    };

    const pointerLocalX = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      return e.clientX - rect.left;
    };

    const onPointerEnter = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const x = pointerLocalX(e);
      enterFrom(x > W / 2 ? W : 0);
    };

    const onPointerLeave = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      if (el.matches(':focus-visible')) return;
      const x = pointerLocalX(e);
      exitTo(x > W / 2 ? W : 0);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (disabledRef.current || e.button > 0) return;
      S.press.g = 1;
      wakeTicker(entry);
    };

    const release = () => {
      S.press.g = 0;
      wakeTicker(entry);
    };

    const onFocus = () => {
      if (el.matches(':focus-visible')) enterFrom(0);
    };

    const onBlur = () => {
      if (!hovered) exitTo(0);
    };

    collapseRef.current = () => {
      hovered = false;
      S.press.g = 0;
      aimEdges(S.L, S.R, 0, 0, PILL_SPRING[0], PILL_SPRING[1]);
      wakeTicker(entry);
    };

    const resizeObserver = new ResizeObserver(reMeasure);
    resizeObserver.observe(el);

    el.addEventListener('pointerenter', onPointerEnter as EventListener);
    el.addEventListener('pointerleave', onPointerLeave as EventListener);
    el.addEventListener('pointerdown', onPointerDown as EventListener);
    el.addEventListener('focus', onFocus);
    el.addEventListener('blur', onBlur);
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    window.addEventListener('resize', reMeasure, { passive: true });

    entry.update(0);

    return () => {
      collapseRef.current = null;
      stopTicker(entry);
      el.style.transform = '';
      el.removeEventListener('pointerenter', onPointerEnter as EventListener);
      el.removeEventListener('pointerleave', onPointerLeave as EventListener);
      el.removeEventListener('pointerdown', onPointerDown as EventListener);
      el.removeEventListener('focus', onFocus);
      el.removeEventListener('blur', onBlur);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
      window.removeEventListener('resize', reMeasure);
      resizeObserver.disconnect();
    };
  }, []);

  const classes = [
    'vs-capsule-action',
    `vs-capsule-action--${variant}`,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const inner = (
    <>
      <span ref={shadeRef} className="vs-capsule-action-shade" aria-hidden="true" />
      <span className="vs-capsule-action-label">{children}</span>
      <span ref={pillRef} className="vs-capsule-action-pill" aria-hidden="true">
        <span className="vs-capsule-action-label">{children}</span>
      </span>
    </>
  );

  if (typeof props.href === 'string') {
    return (
      <a
        ref={node => {
          hostRef.current = node;
        }}
        href={props.href}
        target={props.target}
        rel={props.rel}
        className={classes}
        title={title}
        aria-label={ariaLabel}
        onClick={props.onClick}
        onTouchEnd={props.onTouchEnd}
      >
        {inner}
      </a>
    );
  }

  return (
    <button
      ref={node => {
        hostRef.current = node;
      }}
      type={props.type ?? 'button'}
      disabled={props.disabled}
      aria-busy={props.ariaBusy}
      className={classes}
      title={title}
      aria-label={ariaLabel}
      onClick={props.onClick}
      onTouchEnd={props.onTouchEnd}
    >
      {inner}
    </button>
  );
}
