import { useEffect, useRef, useState } from 'react';

/** Commonform institutional palette. Mirrors the CSS custom properties in commonform-vfx.css. */
export const CF_PALETTE = {
  ivory: '#F2EDE0',
  paper: '#FAF7EF',
  ink: '#141210',
  red: '#B1221A',
  redDeep: '#7D1610',
} as const;

const RM_QUERY = '(prefers-reduced-motion: reduce)';

/** Live `prefers-reduced-motion` flag (SSR-safe). */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(RM_QUERY).matches
      : false,
  );
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia(RM_QUERY);
    const update = () => setReduced(mq.matches);
    update();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', update);
      return () => mq.removeEventListener('change', update);
    }
    mq.addListener(update);
    return () => mq.removeListener(update);
  }, []);
  return reduced;
}

/** Ref that always holds the latest value — lets timers call the newest callback props. */
export function useLatestRef<T>(value: T) {
  const ref = useRef(value);
  ref.current = value;
  return ref;
}

/** Deterministic pseudo-random in [0, 1). */
export function hash01(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

export function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

/** Small timeout registry so every effect can cancel all of its timers in one call. */
export function createTimers() {
  const ids: number[] = [];
  return {
    at(ms: number, fn: () => void) {
      ids.push(window.setTimeout(fn, Math.max(0, ms)));
    },
    clear() {
      ids.forEach((id) => window.clearTimeout(id));
      ids.length = 0;
    },
  };
}

/**
 * Physically jolt an element (desk-shake on stamp impact). Restarts cleanly if called
 * repeatedly. Disabled automatically under prefers-reduced-motion by the CSS.
 */
export function jolt(el: HTMLElement | null | undefined, className = 'cf-jolt', ms = 380): void {
  if (!el) return;
  el.classList.remove(className);
  void el.offsetWidth; // force reflow so the animation restarts
  el.classList.add(className);
  window.setTimeout(() => el.classList.remove(className), ms);
}
