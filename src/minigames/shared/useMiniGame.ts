import { useCallback, useEffect, useRef, useState } from 'react';
import type { MiniGameId, MiniGameOutcome, MiniGameProps, MiniGameResult } from '../types';
import { useReducedMotion } from './useReducedMotion';

export type Status = 'intro' | 'playing' | 'ended';

export interface MiniGameApi {
  status: Status;
  reduced: boolean;
  /** ms since Begin, updated ~5×/s while playing. */
  elapsedMs: number;
  timeLimitMs: number;
  /** Text mirrored into the polite live region (screen readers). */
  live: string;
  announce: (msg: string) => void;
  start: () => void;
  /** Ends the game once. Later calls are ignored. */
  finish: (outcome: MiniGameOutcome, summary: string, score: number) => void;
  skip: () => void;
  /** Fire onComplete right now (the "Continue" button). */
  continueNow: () => void;
  result: MiniGameResult | null;
}

/**
 * Shared lifecycle: intro -> playing -> ended -> onComplete (exactly once).
 * `timeoutSummary` is the closing line used if the time cap is reached.
 */
export function useMiniGame(
  gameId: MiniGameId,
  props: MiniGameProps,
  timeoutSummary: string,
  skipSummary: string,
): MiniGameApi {
  const { onComplete, reducedMotion, timeLimitMs = 45000, autoStart = false, endDelayMs = 3200 } = props;
  const reduced = useReducedMotion(reducedMotion);
  const [status, setStatus] = useState<Status>(autoStart ? 'playing' : 'intro');
  const [elapsedMs, setElapsed] = useState(0);
  const [live, setLive] = useState('');
  const [result, setResult] = useState<MiniGameResult | null>(null);

  const startedAt = useRef<number>(autoStart ? performance.now() : 0);
  const ended = useRef(false);
  const fired = useRef(false);
  const cb = useRef(onComplete);
  cb.current = onComplete;
  const resultRef = useRef<MiniGameResult | null>(null);

  const fire = useCallback(() => {
    if (fired.current || !resultRef.current) return;
    fired.current = true;
    cb.current(resultRef.current);
  }, []);

  const finish = useCallback(
    (outcome: MiniGameOutcome, summary: string, score: number) => {
      if (ended.current) return;
      ended.current = true;
      const r: MiniGameResult = {
        gameId,
        outcome,
        score: Math.round(Math.max(0, Math.min(100, score))),
        durationMs: Math.max(0, Math.round(performance.now() - startedAt.current)),
        summary,
      };
      resultRef.current = r;
      setResult(r);
      setStatus('ended');
      setLive(summary);
    },
    [gameId],
  );

  const start = useCallback(() => {
    startedAt.current = performance.now();
    setStatus('playing');
  }, []);

  // Clock + hard cap.
  useEffect(() => {
    if (status !== 'playing') return;
    const id = window.setInterval(() => {
      const el = performance.now() - startedAt.current;
      setElapsed(el);
      if (el >= timeLimitMs) finish('timeout', timeoutSummary, 25);
    }, 200);
    return () => window.clearInterval(id);
  }, [status, timeLimitMs, finish, timeoutSummary]);

  // Auto-fire after the closing card has had its moment.
  useEffect(() => {
    if (status !== 'ended') return;
    if (endDelayMs <= 0) {
      fire();
      return;
    }
    const id = window.setTimeout(fire, endDelayMs);
    return () => window.clearTimeout(id);
  }, [status, endDelayMs, fire]);

  const skip = useCallback(() => finish('skipped', skipSummary, 0), [finish, skipSummary]);

  return {
    status,
    reduced,
    elapsedMs,
    timeLimitMs,
    live,
    announce: setLive,
    start,
    finish,
    skip,
    continueNow: fire,
    result,
  };
}
