import type { Pt } from '../shared/svg';

export const W = 800;
export const H = 480;

/** The reference weight on the left pan. */
export const LIMIT = 20;
/** |total − LIMIT| ≤ BAND counts as "permissible". */
export const BAND = 2;
/** Hold a permissible weight this long (ms) and the department declares it for you. */
export const AUTO_DECLARE_MS = 1600;
export const MAX_FAILED_DECLARATIONS = 3;

export const PIVOT: Pt = { x: 400, y: 150 };
export const BEAM_HALF = 230;
export const CHAIN = 110;
export const MAX_TILT = 24;

export type ItemId = 'feelings' | 'grudge' | 'fear' | 'dread' | 'hope';

export interface ItemDef {
  id: ItemId;
  name: string;
  weight: number;
  home: Pt;
  /** Spoken/shown when the item lands on the scale. */
  placed: string;
  /** Spoken/shown when the item is taken off again. */
  removed: string;
}

export const ITEMS: readonly ItemDef[] = [
  {
    id: 'feelings',
    name: 'Unresolved Feelings (2014)',
    weight: 9,
    home: { x: 112, y: 432 },
    placed: 'Feelings logged. The 2014 filing cabinet has been reopened.',
    removed: 'Feelings removed. They have not been resolved. They are merely elsewhere.',
  },
  {
    id: 'grudge',
    name: 'Vintage Grudge',
    weight: 7,
    home: { x: 256, y: 432 },
    placed: 'Grudge is well-aged. It has been entered in a regional competition.',
    removed: 'Grudge withdrawn. It will be back.',
  },
  {
    id: 'fear',
    name: 'Fear of Being Read Aloud',
    weight: 6,
    home: { x: 400, y: 432 },
    placed: 'The Reading Room has closed, out of respect.',
    removed: 'Fear removed. Someone, somewhere, has begun to read.',
  },
  {
    id: 'dread',
    name: 'Sunday Dread',
    weight: 12,
    home: { x: 544, y: 432 },
    placed: 'It is Sunday somewhere. The department has been informed, and has gone quiet.',
    removed: 'Dread removed. It is now Monday. This is worse.',
  },
  {
    id: 'hope',
    name: 'A Small Hope',
    weight: -4,
    home: { x: 688, y: 424 },
    placed: 'Item is ascending. A ladder permit has been issued.',
    removed: 'Hope returned to storage. Storage has been told to expect less.',
  },
];

export const itemById = (id: ItemId): ItemDef => ITEMS.find((i) => i.id === id)!;

export const totalOf = (ids: readonly ItemId[]): number => ids.reduce((n, id) => n + itemById(id).weight, 0);

export const inBand = (total: number): boolean => Math.abs(total - LIMIT) <= BAND;

/** Target tilt in degrees; positive = right (player's) pan goes down. */
export const tiltFor = (total: number): number => Math.max(-MAX_TILT, Math.min(MAX_TILT, (total - LIMIT) * 1.7));

export interface Response {
  /** Short label on the "Departmental Response" plaque. */
  label: string;
  /** Rank 0..6 — the department's reaction escalates well beyond the weights involved. */
  rank: number;
  text: string;
  alarm: boolean;
  ok: boolean;
}

export function responseFor(total: number, count: number): Response {
  if (count === 0)
    return {
      label: 'AWAITING',
      rank: 0,
      text: 'Please place baggage on the scale. The scale has been waiting since March.',
      alarm: false,
      ok: false,
    };
  if (total < 0)
    return {
      label: 'WORKING GROUP',
      rank: 1,
      text: 'Net weight is negative. A Working Group has been convened to discover where it went.',
      alarm: false,
      ok: false,
    };
  if (total <= 8)
    return { label: 'MEMO', rank: 1, text: 'Weight noted. A memo has been drafted, and then drafted about.', alarm: false, ok: false };
  if (total <= 14)
    return {
      label: 'COMMITTEE',
      rank: 2,
      text: 'A committee has been formed. It has already adjourned for lunch.',
      alarm: false,
      ok: false,
    };
  if (total < LIMIT - BAND)
    return {
      label: 'SUB-COMMITTEE',
      rank: 3,
      text: 'Nearly compliant. A Sub-Committee for Nearly has been convened.',
      alarm: false,
      ok: false,
    };
  if (inBand(total))
    return {
      label: 'PERMISSIBLE',
      rank: 3,
      text: 'PERMISSIBLE. The Ministry is moved. A sandwich has been commissioned.',
      alarm: false,
      ok: true,
    };
  if (total <= 25)
    return {
      label: 'INQUIRY',
      rank: 4,
      text: 'Slightly over. A Public Inquiry into Slightly has opened. It is heavier than the baggage.',
      alarm: false,
      ok: false,
    };
  if (total <= 31)
    return {
      label: 'COMMISSION',
      rank: 5,
      text: 'OVERWEIGHT. The scale has been signed off sick. A replacement scale (also overweight) is en route.',
      alarm: true,
      ok: false,
    };
  return {
    label: 'EVACUATION',
    rank: 6,
    text: 'The building has been evacuated (symbolically). A fire marshal is present, to take notes.',
    alarm: true,
    ok: false,
  };
}

export const REJECTIONS = [
  { stamp: 'RECLASSIFIED: FURNITURE', text: 'Declaration rejected. Your baggage has been reclassified as furniture. It may be sat upon.' },
  { stamp: 'RECLASSIFIED: COLLEAGUE', text: 'Declaration rejected. The furniture has been reclassified as a colleague. It has opinions.' },
  { stamp: 'WAIVED', text: 'Declaration rejected a third time. The requirement is waived on compassionate grounds and for administrative convenience.' },
] as const;

export const SUCCESS_SUMMARY = (total: number) =>
  `Baggage declared permissible at ${total} units. The Ministry has stamped it, framed it, and filed the frame.`;
export const WAIVED_SUMMARY = 'Baggage waived. The scale has been reassigned to Morale, where it is also overweight.';
export const TIMEOUT_SUMMARY = 'The department has weighed your baggage itself. The result has been classified as "heavy, but fair".';
export const SKIP_SUMMARY = 'Requirement declined. Your baggage has been placed in storage, where it is gaining weight.';

export function scoreFor(elapsedMs: number, failed: number): number {
  return Math.max(40, Math.round(100 - failed * 15 - Math.max(0, elapsedMs / 1000 - 22) * 1.5));
}

/** Positions of landed items on the pan, relative to the dish centre (feet line). */
export const SLOTS: readonly Pt[] = [
  { x: -60, y: 0 },
  { x: 0, y: 0 },
  { x: 60, y: 0 },
  { x: -30, y: -50 },
  { x: 30, y: -50 },
];
export const PAN_SCALE = 0.72;
