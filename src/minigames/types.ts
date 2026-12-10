/**
 * Public contract for the CF-07 bonus mini-games.
 *
 * Every game is a self-contained React component that takes `MiniGameProps`
 * and calls `onComplete` exactly once. No network, no storage, no schema.
 */

export type MiniGameId = 'emotional-baggage' | 'form-out-of-control' | 'poultry-incident';

/**
 * success  – the player did the thing.
 * waived   – the department gave up and "waived" the requirement
 *            (e.g. too many failed attempts). Treat as completed.
 * timeout  – the time cap elapsed; the department resolved it badly on its own.
 * skipped  – the player pressed "Decline this requirement".
 */
export type MiniGameOutcome = 'success' | 'waived' | 'timeout' | 'skipped';

export interface MiniGameResult {
  gameId: MiniGameId;
  outcome: MiniGameOutcome;
  /** 0–100. Purely cosmetic; never required for progression. */
  score: number;
  /** Wall-clock play time (from "Begin Procedure" to the end), in ms. */
  durationMs: number;
  /** The deadpan closing line shown to the player. Safe to log or display. */
  summary: string;
}

export interface MiniGameProps {
  /** Called exactly once when the game ends for ANY reason (see MiniGameOutcome). */
  onComplete: (result: MiniGameResult) => void;
  /**
   * Force reduced motion on/off. Default: follow `prefers-reduced-motion`.
   * When on: no drifting, wobbling, shaking or flashing; interactions still work.
   */
  reducedMotion?: boolean;
  /** Hard cap on play time before the department resolves it itself. Default 45 000 ms. */
  timeLimitMs?: number;
  /** Skip the intro card and start immediately. Default false. */
  autoStart?: boolean;
  /**
   * How long the closing card is shown before `onComplete` fires on its own.
   * The player can also press "Continue". Default 3 200 ms. Use 0 to fire immediately.
   */
  endDelayMs?: number;
  className?: string;
}
