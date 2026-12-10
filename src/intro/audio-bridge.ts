import type { IntroCue, IntroCueInfo } from './timeline';

/**
 * The slice of the CF-03 `CommonformAudio` API this bridge uses. It is declared structurally, so this
 * package has no import from (and no build dependency on) the audio package: pass the singleton in.
 * Every member is optional, so a partial or alternative audio engine works too.
 */
export interface IntroAudioLike {
  click?(): void;
  stamp?(): void;
  ding?(): void;
  carriage?(): void;
  type?(): void;
  ascii?(direction: 'in' | 'out' | 'glitch'): void;
  typewriter?(chars?: number, bell?: boolean): number;
}

export type IntroCueHandler = (cue: IntroCue, info: IntroCueInfo) => void;
export type IntroSoundMap = Partial<Record<IntroCue, (audio: IntroAudioLike, info: IntroCueInfo) => void>>;

/** Default cue → sound mapping for CF-03. Override any entry via `overrides`; pass `null` to silence one. */
export const DEFAULT_INTRO_SOUNDS: IntroSoundMap = {
  // the seal strikes: a mechanical press
  seal: (a) => a.click?.(),
  // the folder glides in: the print-head zip is the closest thing to a whoosh in CF-03
  folder: (a) => a.ascii?.('in'),
  // the cover flips open
  open: (a) => a.click?.(),
  // paper unfolding: two soft presses, the second one slightly later by construction
  unfold: (a) => a.click?.(),
  // the headline sets itself
  typeset: (a) => a.typewriter?.(9, false),
  // THE moment: sync the heavy thunk to the impact frame
  stamp: (a) => a.stamp?.(),
  // the dissolve into the app, and a desk-bell to say the file is now yours
  exit: (a, info) => {
    if (!info.skipped) a.ding?.();
  },
};

/**
 * Turns an audio engine into an `onCue` handler.
 *
 * ```tsx
 * <CommonformIntro onCue={createIntroAudioBridge(commonformAudio)} cueLeadMs={30} />
 * ```
 *
 * Until the audio engine has been enabled by a user gesture, its methods are silent no-ops, so this is
 * safe to wire up unconditionally. Cue handlers never throw into the intro: a failing sound is swallowed.
 */
export function createIntroAudioBridge(
  audio: IntroAudioLike,
  overrides: { [K in IntroCue]?: IntroSoundMap[K] | null } = {},
): IntroCueHandler {
  const map: IntroSoundMap = { ...DEFAULT_INTRO_SOUNDS };
  for (const key of Object.keys(overrides) as IntroCue[]) {
    const fn = overrides[key];
    if (fn === null) delete map[key];
    else if (fn) map[key] = fn;
  }
  return (cue, info) => {
    try {
      map[cue]?.(audio, info);
    } catch {
      /* a broken sound must never break the intro */
    }
  };
}
