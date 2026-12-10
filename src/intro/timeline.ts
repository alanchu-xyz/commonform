/**
 * Commonform intro — the single source of truth for time.
 *
 * Every CSS animation reads its delay/duration from custom properties generated here
 * (`--cfi-<block>-at` / `--cfi-<block>-d`), and every sound cue is scheduled from the same table,
 * so picture and sound cannot drift apart. Change a number here and both move together.
 *
 * All values are milliseconds at speed 1. `speed: 2` plays the whole piece in half the time.
 */

/** Moments worth hanging a sound (or an app reaction) on. */
export type IntroCue =
  | 'start' //   t=0      the overlay is up
  | 'seal' //    ~0.58 s  the institutional seal strikes (rings finish drawing)
  | 'folder' //  ~0.60 s  the official folder slides in
  | 'open' //    ~1.02 s  the folder cover flips open
  | 'unfold' //  ~1.13 s / ~1.26 s  the letter unfolds (index 0 = first fold, 1 = second fold)
  | 'typeset' // ~1.40 s  the headline sets itself
  | 'stamp' //   ~1.88 s  ACTION REQUIRED lands: the impact frame
  | 'exit'; //   ~2.42 s  the overlay starts dissolving into the app (also fires on skip)

export const INTRO_CUES: readonly IntroCue[] = [
  'start',
  'seal',
  'folder',
  'open',
  'unfold',
  'typeset',
  'stamp',
  'exit',
];

export interface IntroCueInfo {
  cue: IntroCue;
  /** 0 for every cue except `unfold` (0 then 1). */
  index: number;
  /** Nominal time of the cue in ms since the intro started, already divided by `speed`. */
  at: number;
  speed: number;
  /** True when the reduced-motion variant is running. */
  reducedMotion: boolean;
  /** True when the cue fired because the viewer skipped (only ever `exit`). */
  skipped: boolean;
}

interface Block {
  at: number;
  d: number;
}

/** Animation blocks, speed 1. Keys become `--cfi-<kebab-key>-at|d`. */
export const BLOCKS = {
  seal: { at: 60, d: 520 }, //         rings + rosette + emblem draw
  strike: { at: 580, d: 320 }, //      seal pulse + shockwave ring
  folder: { at: 600, d: 440 }, //      folder glides in from off-screen right
  dock: { at: 680, d: 340 }, //        seal shrinks onto the folder cover (match cut)
  open: { at: 1020, d: 340 }, //       cover flips open
  unfold1: { at: 1130, d: 320 }, //    middle panel unfolds
  unfold2: { at: 1260, d: 320 }, //    bottom panel unfolds
  rise: { at: 1130, d: 460 }, //       letter lifts out of the folder while unfolding
  folderLeave: { at: 1300, d: 340 }, //folder sinks away
  typeA: { at: 1060, d: 420 }, //      masthead
  typeB: { at: 1400, d: 440 }, //      headline
  typeC: { at: 1520, d: 440 }, //      signature block + fine print
  clipIn: { at: 1560, d: 220 }, //     paperclip appears
  stamp: { at: 1640, d: 240 }, //      stamp flight (impact = at + d)
  impact: { at: 1880, d: 360 }, //     shake, press, ink splatter
  clipFall: { at: 1920, d: 700 }, //   the paperclip is knocked loose
  exit: { at: 2420, d: 420 }, //       dissolve into the app
  drift: { at: 0, d: 2840 }, //        slow camera push-in under everything
} as const satisfies Record<string, Block>;

export type BlockName = keyof typeof BLOCKS;

/** Total length at speed 1: the moment `onComplete` fires. */
export const TOTAL_MS = BLOCKS.exit.at + BLOCKS.exit.d;
/** Nominal impact frame at speed 1 (the `stamp` cue). */
export const IMPACT_MS = BLOCKS.stamp.at + BLOCKS.stamp.d;

/** How long the skip fade takes (not scaled by speed — it must feel instant). */
export const SKIP_FADE_MS = 180;

/** Reduced-motion variant: a static composed frame fades in, holds, fades out. */
export const REDUCED = {
  stampAt: 320,
  exitAt: 1250,
  total: 1550,
} as const;

export interface CueEvent {
  cue: IntroCue;
  index: number;
  at: number;
}

export interface BuiltTimeline {
  /** Custom properties to put on the overlay root. */
  vars: Record<string, string>;
  /** Cues in firing order, times already scaled by 1/speed. */
  cues: CueEvent[];
  exitAt: number;
  totalMs: number;
}

const kebab = (s: string) => s.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());
const ms = (n: number) => `${Math.round(n * 10) / 10}ms`;

export function clampSpeed(speed: number): number {
  return Number.isFinite(speed) ? Math.min(3, Math.max(0.25, speed)) : 1;
}

export function buildTimeline(rawSpeed = 1): BuiltTimeline {
  const speed = clampSpeed(rawSpeed);
  const k = 1 / speed;
  const vars: Record<string, string> = { '--cfi-k': String(k) };
  for (const name of Object.keys(BLOCKS) as BlockName[]) {
    const b: Block = BLOCKS[name];
    vars[`--cfi-${kebab(name)}-at`] = ms(b.at * k);
    vars[`--cfi-${kebab(name)}-d`] = ms(b.d * k);
  }
  vars['--cfi-skip-d'] = ms(SKIP_FADE_MS);
  const s = (n: number) => n * k;
  const cues = [
    { cue: 'start', index: 0, at: 0 },
    { cue: 'seal', index: 0, at: s(BLOCKS.strike.at) },
    { cue: 'folder', index: 0, at: s(BLOCKS.folder.at) },
    { cue: 'open', index: 0, at: s(BLOCKS.open.at) },
    { cue: 'unfold', index: 0, at: s(BLOCKS.unfold1.at) },
    { cue: 'unfold', index: 1, at: s(BLOCKS.unfold2.at) },
    { cue: 'typeset', index: 0, at: s(BLOCKS.typeB.at) },
    { cue: 'stamp', index: 0, at: s(IMPACT_MS) },
    { cue: 'exit', index: 0, at: s(BLOCKS.exit.at) },
  ] as CueEvent[];
  cues.sort((a, b) => a.at - b.at);
  return { vars, cues, exitAt: s(BLOCKS.exit.at), totalMs: s(TOTAL_MS) };
}

export function buildReducedTimeline(rawSpeed = 1): BuiltTimeline {
  const k = 1 / clampSpeed(rawSpeed);
  const vars: Record<string, string> = {
    '--cfi-k': String(k),
    '--cfi-rm-total': ms(REDUCED.total * k),
    '--cfi-skip-d': ms(SKIP_FADE_MS),
  };
  return {
    vars,
    cues: [
      { cue: 'start', index: 0, at: 0 },
      { cue: 'stamp', index: 0, at: REDUCED.stampAt * k },
      { cue: 'exit', index: 0, at: REDUCED.exitAt * k },
    ],
    exitAt: REDUCED.exitAt * k,
    totalMs: REDUCED.total * k,
  };
}
