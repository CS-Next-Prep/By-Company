export interface SpringState {
  x: number;
  v: number;
  g: number;
  k: number;
  c: number;
  e: number;
}

export interface TickerEntry {
  update: (dt: number) => boolean;
}

export type SpringParams = readonly [stiffness: number, damping: number];

export const PILL_SPRING: readonly [SpringParams, SpringParams] = [
  [560, 36],
  [240, 27],
];

export const GHOST_SPRING: readonly [SpringParams, SpringParams] = [
  [440, 36],
  [230, 29],
];

const live = new Set<TickerEntry>();
let raf = 0;
let last = 0;
let reduceMotionQuery: MediaQueryList | null = null;

function isReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  if (!reduceMotionQuery) {
    reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  }
  return reduceMotionQuery.matches;
}

const tick = (now: number) => {
  const dt = Math.min(0.064, (now - last) / 1000 || 0.016);
  last = now;
  for (const entry of live) {
    if (!entry.update(dt)) live.delete(entry);
  }
  raf = live.size ? window.requestAnimationFrame(tick) : 0;
};

export function wakeTicker(entry: TickerEntry): void {
  if (typeof window === 'undefined') return;
  live.add(entry);
  if (!raf) {
    last = performance.now();
    raf = window.requestAnimationFrame(tick);
  }
}

export function stopTicker(entry: TickerEntry): void {
  live.delete(entry);
  if (!live.size && raf && typeof window !== 'undefined') {
    window.cancelAnimationFrame(raf);
    raf = 0;
  }
}

export function isTickerActive(entry: TickerEntry): boolean {
  return live.has(entry);
}

export function makeSpring(x: number, k: number, c: number, e = 0.05): SpringState {
  return { x, v: 0, g: x, k, c, e };
}

export function runSpring(s: SpringState, dt: number): boolean {
  if (isReducedMotion()) {
    s.x = s.g;
    s.v = 0;
    return false;
  }
  const n = Math.max(1, Math.ceil(dt * 120));
  const h = dt / n;
  for (let i = 0; i < n; i++) {
    s.v += (-s.k * (s.x - s.g) - s.c * s.v) * h;
    s.x += s.v * h;
  }
  if (Math.abs(s.v) < s.e && Math.abs(s.x - s.g) < s.e) {
    s.x = s.g;
    s.v = 0;
    return false;
  }
  return true;
}

export function clamp(v: number, a: number, b: number): number {
  return Math.min(b, Math.max(a, v));
}

export function aimEdges(
  L: SpringState,
  R: SpringState,
  l: number,
  r: number,
  lead: SpringParams,
  trail: SpringParams,
): void {
  const dir = l + r - (L.g + R.g);
  const [leading, trailing] = dir >= 0 ? [R, L] : [L, R];
  leading.k = lead[0];
  leading.c = lead[1];
  trailing.k = trail[0];
  trailing.c = trail[1];
  L.g = l;
  R.g = r;
}
