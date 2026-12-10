import type { Pt } from '../shared/svg';

export const W = 800;
export const H = 480;

export type SlotId = 'A' | 'B' | 'C' | 'D';
export type PieceId = 'applicant' | 'justification' | 'signature' | 'carbon';
export const SLOT_IDS: readonly SlotId[] = ['A', 'B', 'C', 'D'];

export const FORM = { x: 250, y: 24, w: 300, h: 432 };
export const SLOT_RECT: Record<SlotId, { x: number; y: number; w: number; h: number }> = {
  A: { x: 270, y: 104, w: 260, h: 62 },
  B: { x: 270, y: 182, w: 260, h: 62 },
  C: { x: 270, y: 260, w: 260, h: 62 },
  D: { x: 270, y: 338, w: 260, h: 62 },
};
export const slotCentre = (s: SlotId): Pt => ({ x: SLOT_RECT[s].x + SLOT_RECT[s].w / 2, y: SLOT_RECT[s].y + SLOT_RECT[s].h / 2 });

export interface PieceDef {
  id: PieceId;
  title: string;
  sub: string;
  label: string;
  home: Pt;
  /** Starting rotation in degrees (180 = upside down). */
  rot: number;
  /** Personality. */
  trait: 'skittish' | 'inverted' | 'heavy' | 'restless';
}

export const PIECES: readonly PieceDef[] = [
  { id: 'applicant', title: 'APPLICANT DETAILS', sub: '(of the applicant)', label: 'Applicant details', home: { x: 112, y: 128 }, rot: 0, trait: 'skittish' },
  { id: 'justification', title: 'JUSTIFICATION', sub: '(for the justification)', label: 'Justification', home: { x: 688, y: 176 }, rot: 180, trait: 'inverted' },
  { id: 'signature', title: 'SIGNATURE', sub: '(or a wavy line)', label: 'Signature', home: { x: 112, y: 312 }, rot: 0, trait: 'heavy' },
  { id: 'carbon', title: 'CARBON COPY', sub: '(of this form)', label: 'Carbon copy', home: { x: 688, y: 336 }, rot: 0, trait: 'restless' },
];
export const pieceById = (id: PieceId) => PIECES.find((p) => p.id === id)!;

export interface Amendment {
  /** ms after the piece is first picked up */
  afterMs: number;
  slot: SlotId;
  text: string;
}
export interface StepDef {
  piece: PieceId;
  /** '*' = whichever slot is left */
  slot: SlotId | '*';
  text: string;
  accepted: string;
  needsUpright?: boolean;
  amend?: readonly Amendment[];
}

export const STEPS: readonly StepDef[] = [
  {
    piece: 'applicant',
    slot: 'C',
    text: 'Please place APPLICANT DETAILS in Slot C. It will try to leave. Please be quicker than a form.',
    accepted: 'Applicant Details accepted. It looks relieved, in the way paper can.',
  },
  {
    piece: 'justification',
    slot: 'A',
    needsUpright: true,
    text: 'Please place JUSTIFICATION in Slot A, the right way up. (Tap a piece to turn it over; R on the keyboard.)',
    accepted: 'Justification accepted. It is now justified.',
  },
  {
    piece: 'signature',
    slot: 'D',
    text: 'Please place SIGNATURE in Slot D.',
    accepted: 'Signature accepted. It has been countersigned by itself.',
    amend: [
      { afterMs: 800, slot: 'B', text: 'Amendment: Slot B, not D. Do not release the Signature.' },
      { afterMs: 3000, slot: 'D', text: 'Further amendment: Slot D, as originally stated. We regret the interval.' },
    ],
  },
  {
    piece: 'carbon',
    slot: '*',
    text: 'Please place the CARBON COPY in the remaining slot. It knows which. It will not say.',
    accepted: 'Carbon Copy accepted. The original has been informed.',
  },
];

const SLOT_QUIPS: Record<SlotId, string> = {
  A: 'Slot A has been informed that it was not requested.',
  B: "Slot B: “I am not that kind of slot.”",
  C: 'Slot C declines, on procedural grounds.',
  D: 'Slot D is, regrettably, a window.',
};

export type Filled = Partial<Record<SlotId, PieceId>>;

export const remainingSlot = (filled: Filled): SlotId | null => SLOT_IDS.find((s) => !filled[s]) ?? null;

export type Evaluation =
  | { ok: true }
  | { ok: false; reason: 'wrong-piece' | 'wrong-slot' | 'inverted' | 'occupied'; quip: string };

/**
 * Pure placement rule. `wantSlot` is whatever the banner says RIGHT NOW (it can be
 * amended mid-drag), which is why it is an argument and not derived from `step`.
 */
export function evaluatePlacement(a: {
  step: number;
  piece: PieceId;
  slot: SlotId;
  rot: number;
  wantSlot: SlotId | null;
  filled: Filled;
}): Evaluation {
  const st = STEPS[a.step];
  if (!st || st.piece !== a.piece)
    return { ok: false, reason: 'wrong-piece', quip: `${SLOT_QUIPS[a.slot]} It was handed the wrong piece. It said so.` };
  if (a.filled[a.slot]) return { ok: false, reason: 'occupied', quip: `Slot ${a.slot} is occupied. It has asked not to be disturbed.` };
  if (a.wantSlot !== a.slot) return { ok: false, reason: 'wrong-slot', quip: SLOT_QUIPS[a.slot] };
  const turns = ((Math.round(a.rot / 180) % 2) + 2) % 2;
  if (st.needsUpright && turns !== 0)
    return {
      ok: false,
      reason: 'inverted',
      quip: `Slot ${a.slot} rejects the Justification: INVERTED. It reads upside down. So, in fairness, does the Justification.`,
    };
  return { ok: true };
}

export const FINAL_SUMMARY = 'Form 27-B/ii has completed itself and left the building. It will be in touch.';
export const TIMEOUT_SUMMARY = 'The form has been completed by the form. It is approved, provisionally, subject to itself.';
export const SKIP_SUMMARY = 'Requirement declined. The form has noted your absence and filled in your part.';

export function scoreFor(elapsedMs: number, misses: number): number {
  return Math.max(45, Math.round(100 - misses * 6 - Math.max(0, elapsedMs / 1000 - 25) * 1.5));
}
