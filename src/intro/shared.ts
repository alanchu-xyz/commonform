import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react';

/** Commonform institutional palette. Mirrors the custom properties in commonform-intro.css. */
export const CF_PALETTE = {
  ivory: '#F2EDE0',
  paper: '#FAF7EF',
  ink: '#141210',
  red: '#B1221A',
  redDeep: '#7D1610',
} as const;

const RM_QUERY = '(prefers-reduced-motion: reduce)';

function subscribeReduced(cb: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {};
  const mq = window.matchMedia(RM_QUERY);
  if (typeof mq.addEventListener === 'function') {
    mq.addEventListener('change', cb);
    return () => mq.removeEventListener('change', cb);
  }
  mq.addListener(cb);
  return () => mq.removeListener(cb);
}

/** Live `prefers-reduced-motion` flag. SSR-safe (false on the server). */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReduced,
    () =>
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia(RM_QUERY).matches
        : false,
    () => false,
  );
}

/** Ref that always holds the latest value, so long-lived timers call the newest callback props. */
export function useLatestRef<T>(value: T) {
  const ref = useRef(value);
  ref.current = value;
  return ref;
}

/** `useLayoutEffect` without the SSR warning. */
export const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const SEEN_PREFIX = 'cf-intro-seen:';

/** Has this viewer already watched the intro in this tab session? Never throws. */
export function hasSeenIntro(key: string | undefined): boolean {
  if (!key || typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(SEEN_PREFIX + key) === '1';
  } catch {
    return false;
  }
}

export function markIntroSeen(key: string | undefined): void {
  if (!key || typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(SEEN_PREFIX + key, '1');
  } catch {
    /* storage unavailable (private mode, sandboxed iframe): the intro simply plays again */
  }
}

/** Forget the "seen" flag, e.g. for a "replay intro" menu item. */
export function resetIntroSeen(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(SEEN_PREFIX + key);
  } catch {
    /* ignore */
  }
}
