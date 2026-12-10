import type { Pt } from '../shared/svg';

export type Phase = 'paper' | 'hunt' | 'lure' | 'ratify' | 'stamping' | 'done';

export const W = 800;
export const H = 480;

export const TRAY = { x: 28, y: 326, w: 160, h: 124 };
export const TRAY_CENTRE: Pt = { x: 108, y: 392 };
export const CERT = { x: 596, y: 306, w: 176, h: 150 };
export const CERT_CENTRE: Pt = { x: 684, y: 424 };
export const NEST: Pt = { x: 474, y: 398 };
export const STAMP_HOME: Pt = { x: 474, y: 372 };
export const LURE: Pt = { x: 262, y: 438 };
export const HEN_AT_LURE: Pt = { x: 356, y: 442 };
export const BAIT_HOME: Pt = { x: 272, y: 350 };

export interface SheetDef {
  id: number;
  line1: string;
  line2: string;
  label: string;
  filedLine: string;
  start: Pt;
  /** px / second */
  v: Pt;
  phi: number;
  w: number;
}

export const SHEETS: readonly SheetDef[] = [
  {
    id: 0,
    line1: 'FORM 11',
    line2: '(void, again)',
    label: 'Form 11, void again',
    filedLine: "Form 11 filed under 'Void, Recurring'.",
    start: { x: 120, y: 190 },
    v: { x: 38, y: -22 },
    phi: 0.4,
    w: 2.1,
  },
  {
    id: 1,
    line1: 'EXPENSES',
    line2: 'grain, 40kg',
    label: 'Expense claim for grain',
    filedLine: 'Grain expenses approved. Retrospectively. Twice.',
    start: { x: 290, y: 140 },
    v: { x: -34, y: 30 },
    phi: 1.9,
    w: 1.7,
  },
  {
    id: 2,
    line1: 'MINUTES',
    line2: '(partly eaten)',
    label: 'Minutes of the last meeting, partly eaten',
    filedLine: "Minutes restored. Action points: 'bok'.",
    start: { x: 480, y: 200 },
    v: { x: 30, y: 26 },
    phi: 3.1,
    w: 2.4,
  },
  {
    id: 3,
    line1: 'REVIEW',
    line2: 'exceeds eggs.',
    label: 'Performance review, exceeds expectations',
    filedLine: "Review filed. Subject's pay raised, in seed.",
    start: { x: 640, y: 150 },
    v: { x: -26, y: -34 },
    phi: 4.6,
    w: 1.9,
  },
];

/** Where the drifting sheets may roam. */
export const AIR = { x0: 56, x1: 744, y0: 76, y1: 262 };

export function inTrayZone(p: Pt): boolean {
  return p.x > TRAY.x - 24 && p.x < TRAY.x + TRAY.w + 24 && p.y > TRAY.y - 70 && p.y < TRAY.y + TRAY.h + 24;
}
export function inCertZone(p: Pt): boolean {
  return p.x > CERT.x - 20 && p.x < CERT.x + CERT.w + 20 && p.y > CERT.y - 30 && p.y < CERT.y + CERT.h + 24;
}
export function inLureZone(p: Pt): boolean {
  return Math.hypot((p.x - LURE.x) / 1.15, p.y - LURE.y) < 70;
}

export const ORDERS: Record<Phase, { tag: string; text: string }> = {
  paper: {
    tag: 'Notice 1 of 3',
    text: 'Paperwork has escaped. The department requests that it be returned to the IN tray, by hand, with dignity.',
  },
  hunt: {
    tag: 'Notice 2 of 3',
    text: 'The Official Stamp is missing. It was last seen beneath the Hen, who has declined to move. Offer her the Grain Memo at the marked spot.',
  },
  lure: {
    tag: 'Notice 2½ of 3',
    text: 'The Hen has been moved by lunch. Please do not make eye contact.',
  },
  ratify: {
    tag: 'Notice 3 of 3',
    text: 'The stamp is found. It was under the Hen. This has been noted as "obvious". Apply it to the Notice of Correction.',
  },
  stamping: { tag: 'Notice 3 of 3', text: 'Stamping in progress. Please hold your breath.' },
  done: { tag: 'Closed', text: 'Matter concluded. Please applaud quietly.' },
};

const QUIPS: Record<Phase, string[]> = {
  paper: ['BOK.', 'IN A MEETING.', 'NOT NOW.', 'CIRCULATE.'],
  hunt: ['NO.', 'SITTING.', 'PENDING.', 'NOT MOVING.'],
  lure: ['LUNCH.', 'BOK BOK.', 'ONE MOMENT.'],
  ratify: ['PROCEED.', 'HURRY.', 'BOK?'],
  stamping: ['NO.'],
  done: ['THANK YOU.', 'NOTED.'],
};
export function quip(phase: Phase, n: number): string {
  const q = QUIPS[phase];
  return q[((n % q.length) + q.length) % q.length];
}

export const FINAL_SUMMARY =
  'The correction has been stamped. The stamp, it emerges, has only ever said PROMOTED. The Hen is now Deputy Director of Eggs (Acting) and has requested the stamp.';
export const TIMEOUT_SUMMARY =
  'The department has resolved the incident itself. The paperwork was filed by the Hen, who is now Deputy Director. No one has checked.';
export const SKIP_SUMMARY = 'Requirement declined. The Hen has been told. She has noted it.';

export function scoreFor(elapsedMs: number, squawks: number, misses: number): number {
  const slow = Math.max(0, elapsedMs / 1000 - 25);
  return Math.max(40, Math.round(100 - squawks * 4 - misses * 5 - slow * 1.5));
}
