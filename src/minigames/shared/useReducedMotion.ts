import { useEffect, useState } from 'react';

/** `override` wins; otherwise follows the OS `prefers-reduced-motion` setting live. */
export function useReducedMotion(override?: boolean): boolean {
  const [system, setSystem] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setSystem(mq.matches);
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, []);
  return override ?? system;
}
