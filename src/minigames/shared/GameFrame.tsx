import { useEffect, useRef, type ReactNode } from 'react';
import type { MiniGameApi } from './useMiniGame';
import './minigames.css';

interface Props {
  api: MiniGameApi;
  gameId: string;
  formNo: string;
  title: string;
  /** Intro card copy. */
  briefing: ReactNode;
  /** Tiny "how do I play" strip under the stage. */
  controls: ReactNode;
  className?: string;
  /** Deadpan instruction bar rendered above the stage (HTML, so it scales and is readable). */
  orders?: ReactNode;
  /** Extra class on the stage (e.g. `cfmg-shake`). */
  stageClass?: string;
  children: ReactNode;
}

/** Ministry crest — original mark: a stamp ring with a quill-nib "C". */
function Crest() {
  return (
    <svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true" className="cfmg-crest">
      <circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <circle cx="24" cy="24" r="16.5" fill="none" stroke="currentColor" strokeWidth="0.9" strokeDasharray="2 2.4" />
      <path
        d="M30.5 15.5a10 10 0 1 0 0 17"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.4"
        strokeLinecap="butt"
      />
      <path d="M24 9v5M24 34v5" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

export function GameFrame({ api, gameId, formNo, title, briefing, controls, className, orders, stageClass, children }: Props) {
  const beginRef = useRef<HTMLButtonElement>(null);
  const continueRef = useRef<HTMLButtonElement>(null);
  const pct = Math.min(100, (api.elapsedMs / api.timeLimitMs) * 100);

  useEffect(() => {
    if (api.status === 'intro') beginRef.current?.focus({ preventScroll: true });
    if (api.status === 'ended') continueRef.current?.focus({ preventScroll: true });
  }, [api.status]);

  return (
    <section
      className={`cfmg ${className ?? ''}`}
      data-game={gameId}
      data-status={api.status}
      data-reduced={api.reduced ? 'true' : 'false'}
      aria-label={title}
    >
      <header className="cfmg-head">
        <Crest />
        <div className="cfmg-head-text">
          <span className="cfmg-eyebrow">Commonform · Office of Optional Procedures</span>
          <h2 className="cfmg-title">{title}</h2>
        </div>
        <span className="cfmg-formno">{formNo}</span>
        <button type="button" className="cfmg-btn cfmg-btn-quiet" onClick={api.skip} disabled={api.status === 'ended'}>
          Decline this requirement
        </button>
      </header>

      <div
        className="cfmg-clock"
        role="progressbar"
        aria-label="Time before the department intervenes"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
      >
        <i style={{ width: `${pct}%` }} />
      </div>

      <div className="cfmg-stagewrap">
        {orders}
        <div className={`cfmg-stage ${stageClass ?? ''}`} aria-hidden={api.status === 'intro' ? true : undefined}>
          {children}
        </div>

        {api.status === 'intro' && (
          <div className="cfmg-overlay" role="dialog" aria-modal="false" aria-label={`${title}: briefing`}>
            <div className="cfmg-card">
              <p className="cfmg-eyebrow">Optional procedure · {formNo}</p>
              <h3>{title}</h3>
              <div className="cfmg-briefing">{briefing}</div>
              <button ref={beginRef} type="button" className="cfmg-btn cfmg-btn-primary" onClick={api.start}>
                Begin procedure
              </button>
            </div>
          </div>
        )}

        {api.status === 'ended' && api.result && (
          <div className="cfmg-overlay cfmg-overlay-end" role="dialog" aria-modal="false" aria-label="Outcome">
            <div className="cfmg-card">
              <div className={`cfmg-seal cfmg-seal-${api.result.outcome}`} aria-hidden="true">
                {api.result.outcome === 'success'
                  ? 'Processed'
                  : api.result.outcome === 'waived'
                    ? 'Waived'
                    : api.result.outcome === 'timeout'
                      ? 'Resolved'
                      : 'Declined'}
              </div>
              <p className="cfmg-summary">{api.result.summary}</p>
              <button
                ref={continueRef}
                type="button"
                className="cfmg-btn cfmg-btn-primary"
                onClick={api.continueNow}
              >
                Continue
              </button>
            </div>
          </div>
        )}
      </div>

      <p className="cfmg-controls">{controls}</p>
      <p className="cfmg-sr" role="status" aria-live="polite">
        {api.live}
      </p>
    </section>
  );
}
