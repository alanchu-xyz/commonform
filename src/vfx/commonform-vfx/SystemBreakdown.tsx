import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { createTimers, cx, usePrefersReducedMotion, useLatestRef } from './shared';

export const DEFAULT_BREAKDOWN_MESSAGES: readonly string[] = [
  'ERROR 0xH0M0: Your feelings exceed the 255-character limit.',
  'Form CF-7 cannot be processed until Form CF-7 has been processed.',
  'You have been placed in a queue. Position: 4,812,339. Estimated wait: one (1) lifetime.',
  'Please do not exist while the system is updating.',
  'Your humanity has been forwarded to the wrong department.',
  'Exception: SIGH. Core values dumped to Annex 9 (missing).',
  'This error has been filed in triplicate. Two copies were lost.',
  'Please hold. Your existence is important to us.',
];

export interface SystemBreakdownProps {
  /** Rising edge starts a breakdown. Once started it always runs to completion. */
  active: boolean;
  /** Content to distort. Omit to render a full-screen overlay over the whole app. */
  children?: ReactNode;
  durationMs?: number;
  /** 0..1 — scales jitter, colour misregistration and number of dialogs. Default 0.7. */
  intensity?: number;
  messages?: readonly string[];
  /** Headline shown during the restore beat. */
  resolution?: string;
  resolutionDetail?: string;
  onComplete?: () => void;
  className?: string;
  zIndex?: number;
}

type Phase = 'idle' | 'failing' | 'restoring';

// Normalised dialog positions (0..1 of free space) — composed, not random.
const SLOTS: Array<[number, number]> = [
  [0.08, 0.1], [0.72, 0.2], [0.22, 0.44], [0.86, 0.58], [0.4, 0.16], [0.04, 0.72], [0.58, 0.82], [0.3, 0.64],
];

/**
 * Controlled bureaucratic system failure: stepped jitter + ink/red misregistration of the
 * wrapped content, data-tear strips, cascading absurd notices, a progress bar that goes
 * backwards, then a dry "SYSTEM RESTORED" beat. No full-field flashes (strobe-safe).
 */
export function SystemBreakdown(props: SystemBreakdownProps) {
  const {
    active,
    children,
    durationMs = 3400,
    intensity = 0.7,
    messages = DEFAULT_BREAKDOWN_MESSAGES,
    resolution = 'SYSTEM RESTORED',
    resolutionDetail = 'The preceding incident did not occur.',
    className,
    zIndex = 9000,
  } = props;
  const reduced = usePrefersReducedMotion();
  const live = useLatestRef(props);
  const [phase, setPhase] = useState<Phase>('idle');
  const [run, setRun] = useState(0);
  const prev = useRef(false);
  const busy = useRef(false);

  const dur = reduced ? Math.min(durationMs, 2600) : durationMs;
  const failMs = Math.round(dur * 0.76);
  const i = Math.max(0, Math.min(1, intensity));
  const count = Math.max(2, Math.min(messages.length, Math.round(3 + i * 3)));
  const shown = messages.slice(0, count);
  const gap = Math.round((failMs * 0.72) / count);

  useEffect(() => {
    if (active && !prev.current && !busy.current) {
      busy.current = true;
      setRun((r) => r + 1);
    }
    prev.current = active;
  }, [active]);

  useEffect(() => {
    if (run === 0) return;
    const timers = createTimers();
    setPhase('failing');
    timers.at(failMs, () => setPhase('restoring'));
    timers.at(dur, () => {
      busy.current = false;
      setPhase('idle');
      live.current.onComplete?.();
    });
    return () => timers.clear();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);

  const on = phase !== 'idle';
  const vars = {
    '--cf-bd-i': String(i),
    '--cf-bd-fail': `${failMs}ms`,
    zIndex,
  } as CSSProperties;

  const overlay = on ? (
    <div
      className={cx('cf-breakdown__overlay', children === undefined && 'is-fullscreen', `is-${phase}`)}
      style={vars}
      aria-hidden="true"
    >
      <div className="cf-breakdown__scan" />
      {phase === 'failing' && !reduced && (
        <>
          <div className="cf-breakdown__tear" style={{ '--y': '18%', '--d': '0ms' } as CSSProperties}>
            <span>{'VOID WHERE PROHIBITED ██ SEE ANNEX █ '.repeat(6)}</span>
          </div>
          <div className="cf-breakdown__tear is-thin" style={{ '--y': '57%', '--d': '-420ms' } as CSSProperties}>
            <span>{'0110 § HUMAN.SYS § NOT RESPONDING § '.repeat(6)}</span>
          </div>
          <div className="cf-breakdown__tear is-red" style={{ '--y': '79%', '--d': '-900ms' } as CSSProperties}>
            <span>{'█ REDACTED █ REDACTED █ '.repeat(8)}</span>
          </div>
        </>
      )}
      {phase === 'failing' &&
        shown.map((msg, n) => {
          const [fx, fy] = SLOTS[n % SLOTS.length];
          return (
            <div
              key={n}
              className="cf-breakdown__dialog"
              style={{ '--fx': fx, '--fy': fy, animationDelay: `${n * gap}ms` } as CSSProperties}
            >
              <div className="cf-breakdown__dialog-bar">
                <span>{`NOTICE ${404 + n * 37}-${'ABCDEFGH'[n % 8]}`}</span>
                <span aria-hidden="true">{'×'}</span>
              </div>
              <p>{msg}</p>
              <div className="cf-breakdown__dialog-btns">
                <span>ACKNOWLEDGE</span>
                <span>ACKNOWLEDGE ANYWAY</span>
              </div>
            </div>
          );
        })}
      <div className="cf-breakdown__progress">
        <span className="cf-breakdown__progress-label">
          {phase === 'restoring' ? 'ADMINISTRATIVE REALITY: RESTORED' : 'RESTORING ADMINISTRATIVE REALITY… UNDOING PROGRESS'}
        </span>
        <span className="cf-breakdown__progress-track">
          <span className="cf-breakdown__progress-fill" />
        </span>
      </div>
      {phase === 'restoring' && (
        <div className="cf-breakdown__restored">
          <strong>{resolution}</strong>
          <span>{resolutionDetail}</span>
        </div>
      )}
    </div>
  ) : null;

  const sr = on ? (
    <span className="cf-sr-only" role="status" aria-live="polite">
      {phase === 'restoring' ? `${resolution}. ${resolutionDetail}` : 'System malfunction.'}
    </span>
  ) : null;

  if (children === undefined) {
    if (!on || typeof document === 'undefined') return null;
    return createPortal(
      <>
        {overlay}
        {sr}
      </>,
      document.body,
    );
  }

  return (
    <div
      className={cx('cf-breakdown', on && `is-${phase}`, reduced && 'is-reduced', className)}
      style={{ '--cf-bd-i': String(i) } as CSSProperties}
      aria-busy={phase === 'failing' || undefined}
    >
      <div className="cf-breakdown__content">{children}</div>
      {overlay}
      {sr}
    </div>
  );
}

export default SystemBreakdown;
