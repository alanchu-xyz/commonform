import type { PointerEvent as ReactPointerEvent } from 'react';

export interface Pt {
  x: number;
  y: number;
}

/**
 * Convert a pointer event into viewBox coordinates of `svg`.
 * Every stage uses `preserveAspectRatio="xMidYMid meet"` and a container with the
 * same aspect ratio, so a linear map from the bounding box is exact.
 */
export function toStage(
  svg: SVGSVGElement,
  e: { clientX: number; clientY: number },
  vbW: number,
  vbH: number,
): Pt {
  const r = svg.getBoundingClientRect();
  const w = r.width || vbW;
  const h = r.height || vbH;
  return { x: ((e.clientX - r.left) / w) * vbW, y: ((e.clientY - r.top) / h) * vbH };
}

export function capture(e: ReactPointerEvent<Element>) {
  try {
    e.currentTarget.setPointerCapture?.(e.pointerId);
  } catch {
    /* synthetic events (tests) have no active pointer */
  }
}

export function release(e: ReactPointerEvent<Element>) {
  try {
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  } catch {
    /* noop */
  }
}

export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
export const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
export const pick = <T,>(arr: readonly T[], i: number): T => arr[((i % arr.length) + arr.length) % arr.length];
