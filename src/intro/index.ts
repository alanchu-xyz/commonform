export { CommonformIntro, DEFAULT_COPY } from './CommonformIntro';
export type {
  CommonformIntroHandle,
  CommonformIntroProps,
  IntroCompleteInfo,
  IntroCompleteReason,
  IntroCopy,
} from './CommonformIntro';

export { SealGraphic } from './SealGraphic';
export type { SealGraphicProps } from './SealGraphic';
export { StampGraphic } from './StampGraphic';
export type { StampGraphicProps } from './StampGraphic';

export { INTRO_CUES, BLOCKS, TOTAL_MS, IMPACT_MS, buildTimeline } from './timeline';
export type { IntroCue, IntroCueInfo } from './timeline';

export { createIntroAudioBridge, DEFAULT_INTRO_SOUNDS } from './audio-bridge';
export type { IntroAudioLike, IntroCueHandler, IntroSoundMap } from './audio-bridge';

export { CF_PALETTE, usePrefersReducedMotion, hasSeenIntro, resetIntroSeen } from './shared';
