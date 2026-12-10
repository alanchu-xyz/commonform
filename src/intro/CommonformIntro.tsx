import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { SealGraphic } from './SealGraphic';
import { StampGraphic } from './StampGraphic';
import {
  hasSeenIntro,
  markIntroSeen,
  useIsoLayoutEffect,
  useLatestRef,
  usePrefersReducedMotion,
} from './shared';
import {
  SKIP_FADE_MS,
  buildReducedTimeline,
  buildTimeline,
  clampSpeed,
  type IntroCue,
  type IntroCueInfo,
} from './timeline';

/* -------------------------------------------------------------------------------------------------
 * Public types
 * ----------------------------------------------------------------------------------------------- */

export type IntroCompleteReason = 'finished' | 'skipped' | 'seen';

export interface IntroCompleteInfo {
  reason: IntroCompleteReason;
  /** ms since the intro started (0 when `reason` is `seen`). */
  elapsedMs: number;
  reducedMotion: boolean;
}

/** All on-screen words, so the piece can be localised or re-themed without touching the markup. */
export interface IntroCopy {
  ariaLabel: string;
  wordmark: string;
  office: string;
  formCode: string;
  revision: string;
  eyebrow: string;
  recipient: string;
  dueLabel: string;
  dueValue: string;
  headline: [string, string];
  signLabel: string;
  dateLabel: string;
  finePrint: string;
  stampTop: string;
  stampBottom: string;
  tabLabel: string;
  folderCaption: string;
  sealRing: string;
  skip: string;
  skipNote: string;
  skipAria: string;
}

export const DEFAULT_COPY: IntroCopy = {
  ariaLabel: 'Commonform. Action required.',
  wordmark: 'Commonform',
  office: 'Office of Necessary Paperwork',
  formCode: 'Form CF-06',
  revision: 'Rev. 14',
  eyebrow: 'Notice of Required Action',
  recipient: 'To: The Applicant (Presumed)',
  dueLabel: 'Due',
  dueValue: 'Yesterday',
  headline: ['A matter has been', 'filed on your behalf.'],
  signLabel: 'Applicant',
  dateLabel: 'Date',
  finePrint: 'Estimated time to read this notice: 4–6 business days.',
  stampTop: 'ACTION',
  stampBottom: 'REQUIRED',
  tabLabel: 'Filed under: Later',
  folderCaption: 'Official business',
  sealRing: 'COMMONFORM • OFFICE OF NECESSARY PAPERWORK • IN TRIPLICATE • ',
  skip: 'Skip',
  skipNote: 'Form S-1 waived',
  skipAria: 'Skip introduction',
};

export interface CommonformIntroHandle {
  /** Skip now. Same as a click or a key press. No-op unless the intro is playing. */
  skip(): void;
  /** Play again from the start. */
  replay(): void;
}

export interface CommonformIntroProps {
  /**
   * The application. Rendered immediately underneath, mounted once and never remounted, but inert and
   * hidden from assistive tech until the dissolve begins. Omit it to use the intro as a pure overlay.
   */
  children?: ReactNode;
  /** Start playing. Rising edge replays. Default true. */
  play?: boolean;
  /** Playback speed, 0.25–3. Default 1 (about 2.8 s). */
  speed?: number;
  /** `auto` follows the OS setting; `always` forces the reduced variant (useful for testing). */
  reducedMotion?: 'auto' | 'always';
  /** Click, tap or any key skips. Default true. */
  skippable?: boolean;
  /**
   * Fire sound cues this many ms early to cover output latency (Bluetooth, mobile). Default 0.
   * Only the callback moves; the picture stays on the master clock.
   */
  cueLeadMs?: number;
  /** If set, the intro plays once per tab session under this key and is skipped on later mounts. */
  rememberKey?: string;
  /** Override any of the on-screen words. */
  copy?: Partial<IntroCopy>;
  /** Fires on the master clock. See `IntroCue` and INTEGRATION.md. Timer-backed: fires in background tabs too. */
  onCue?: (cue: IntroCue, info: IntroCueInfo) => void;
  /** Fires once if the viewer skips, before `onComplete`. */
  onSkip?: () => void;
  /** Fires once when the overlay has fully gone (or immediately when `rememberKey` was already seen). */
  onComplete?: (info: IntroCompleteInfo) => void;
  /** Stacking order of the overlay. Default 10000. */
  zIndex?: number;
  className?: string;
}

type Phase = 'playing' | 'exiting' | 'done';

/* -------------------------------------------------------------------------------------------------
 * Fixed decoration data (module scope: computed once, identical on server and client)
 * ----------------------------------------------------------------------------------------------- */

/** Ink splatter thrown off the stamp at impact. x/y are in sheet-width units (1u = 1% of sheet width). */
const SPLAT = Array.from({ length: 16 }, (_, i) => {
  const a = (i / 16) * Math.PI * 2 + (i % 3) * 0.21;
  const r = 0.9 + ((i * 37) % 11) / 11; // 0.9–1.9
  return {
    x: Math.cos(a) * (52 + r * 11),
    y: Math.sin(a) * (24 + r * 7),
    s: 0.45 + (((i * 53) % 7) / 7) * 0.9,
    d: (i % 5) * 14,
  };
});

const cx = (...parts: Array<string | false | undefined>) => parts.filter(Boolean).join(' ');
const v = (o: Record<string, string | number>) => o as unknown as CSSProperties;

function Line({ children, i = 0, className }: { children: ReactNode; i?: number; className?: string }) {
  return (
    <span className={cx('cfi-ln', className)}>
      <span className="cfi-ln-i" style={v({ '--i': i })}>
        {children}
      </span>
    </span>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Component
 * ----------------------------------------------------------------------------------------------- */

export const CommonformIntro = forwardRef<CommonformIntroHandle, CommonformIntroProps>(function CommonformIntro(
  {
    children,
    play = true,
    speed = 1,
    reducedMotion = 'auto',
    skippable = true,
    cueLeadMs = 0,
    rememberKey,
    copy: copyOverride,
    onCue,
    onSkip,
    onComplete,
    zIndex = 10000,
    className,
  },
  ref,
) {
  const copy = useMemo<IntroCopy>(() => ({ ...DEFAULT_COPY, ...copyOverride }), [copyOverride]);
  const systemReduced = usePrefersReducedMotion();
  const reduced = reducedMotion === 'always' || systemReduced;
  const safeSpeed = clampSpeed(speed);

  const [phase, setPhase] = useState<Phase>(() => (play && !hasSeenIntro(rememberKey) ? 'playing' : 'done'));
  const [skipped, setSkipped] = useState(false);
  const [runId, setRunId] = useState(0);

  const phaseRef = useRef<Phase>(phase);
  phaseRef.current = phase;
  const cb = useLatestRef({ onCue, onSkip, onComplete, reduced, safeSpeed });
  const timers = useRef<number[]>([]);
  const startedAt = useRef(0);
  const finishedRef = useRef(true);
  const appRef = useRef<HTMLDivElement>(null);
  const skipBtn = useRef<HTMLButtonElement>(null);
  const prevFocus = useRef<Element | null>(null);

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  const finish = useCallback(
    (reason: IntroCompleteReason) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      clearTimers();
      setPhase('done');
      markIntroSeen(rememberKey);
      const prev = prevFocus.current as HTMLElement | null;
      if (prev && prev !== document.body && document.contains(prev) && typeof prev.focus === 'function') {
        prev.focus({ preventScroll: true });
      }
      cb.current.onComplete?.({
        reason,
        elapsedMs: Math.round(performance.now() - startedAt.current),
        reducedMotion: cb.current.reduced,
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rememberKey],
  );

  const skip = useCallback(() => {
    if (phaseRef.current !== 'playing' || finishedRef.current) return;
    clearTimers();
    phaseRef.current = 'exiting';
    setSkipped(true);
    setPhase('exiting');
    const now = Math.round(performance.now() - startedAt.current);
    cb.current.onCue?.('exit', {
      cue: 'exit',
      index: 0,
      at: now,
      speed: cb.current.safeSpeed,
      reducedMotion: cb.current.reduced,
      skipped: true,
    });
    cb.current.onSkip?.();
    timers.current = [window.setTimeout(() => finish('skipped'), SKIP_FADE_MS)];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finish]);

  useImperativeHandle(
    ref,
    () => ({
      skip,
      replay() {
        clearTimers();
        finishedRef.current = true;
        setSkipped(false);
        setRunId((n) => n + 1);
        setPhase('playing');
      },
    }),
    [skip],
  );

  // Rising edge of `play` restarts; falling edge does nothing (a run always finishes).
  const prevPlay = useRef(play);
  useEffect(() => {
    if (play && !prevPlay.current && phaseRef.current === 'done') {
      setSkipped(false);
      setRunId((n) => n + 1);
      setPhase('playing');
    }
    prevPlay.current = play;
  }, [play]);

  // `seen` mounts: nothing to show, but the contract says onComplete fires once.
  useEffect(() => {
    if (phase === 'done' && play && runId === 0 && hasSeenIntro(rememberKey)) {
      cb.current.onComplete?.({ reason: 'seen', elapsedMs: 0, reducedMotion: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const active = phase !== 'done';

  // The master clock. One timer per cue, all measured from the same start.
  // Depends on `active`, not `phase`: playing -> exiting must not tear the clock down.
  useEffect(() => {
    if (!active) return;
    finishedRef.current = false;
    startedAt.current = performance.now();
    prevFocus.current = typeof document !== 'undefined' ? document.activeElement : null;

    const { reduced: rm, safeSpeed: sp } = cb.current;
    const tl = rm ? buildReducedTimeline(sp) : buildTimeline(sp);
    const lead = Math.max(0, cueLeadMs);
    const list: number[] = [];
    for (const c of tl.cues) {
      list.push(
        window.setTimeout(
          () =>
            cb.current.onCue?.(c.cue, {
              cue: c.cue,
              index: c.index,
              at: c.at,
              speed: sp,
              reducedMotion: rm,
              skipped: false,
            }),
          Math.max(0, c.at - lead),
        ),
      );
    }
    list.push(
      window.setTimeout(() => {
        if (phaseRef.current === 'playing') {
          phaseRef.current = 'exiting';
          setPhase('exiting');
        }
      }, tl.exitAt),
    );
    list.push(window.setTimeout(() => finish('finished'), tl.totalMs));
    timers.current = list;

    skipBtn.current?.focus({ preventScroll: true });
    return () => {
      // Unmount or a new run: cancel quietly, no callbacks.
      clearTimers();
      finishedRef.current = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId, active, cueLeadMs]);

  // Keep the app inert and silent for assistive tech until the dissolve begins.
  useIsoLayoutEffect(() => {
    const el = appRef.current;
    if (!el) return;
    const locked = phase === 'playing';
    el.toggleAttribute('inert', locked);
    if (locked) el.setAttribute('aria-hidden', 'true');
    else el.removeAttribute('aria-hidden');
  }, [phase]);

  // Any key skips (except Tab/Shift, which must still reach the button, and browser shortcuts).
  useEffect(() => {
    if (phase !== 'playing' || !skippable) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Tab' || e.key === 'Shift' || e.key === 'Meta' || e.key === 'Control' || e.key === 'Alt') return;
      e.preventDefault();
      e.stopPropagation();
      skip();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [phase, skippable, skip]);

  const onPointerDown = (e: ReactPointerEvent) => {
    if (!skippable || phase !== 'playing') return;
    e.preventDefault();
    skip();
  };

  const timeline = useMemo(
    () => (reduced ? buildReducedTimeline(safeSpeed) : buildTimeline(safeSpeed)),
    [reduced, safeSpeed],
  );
  const rootStyle = useMemo(() => v({ ...timeline.vars, '--cfi-z': zIndex }), [timeline, zIndex]);

  return (
    <>
      {children !== undefined && (
        <div ref={appRef} className="cfi-app" data-cfi-phase={phase}>
          {children}
        </div>
      )}

      {active && (
        <div
          key={runId}
          className={cx('cfi-root', className)}
          data-phase={phase}
          data-motion={reduced ? 'reduced' : 'full'}
          data-skipped={skipped ? 'true' : undefined}
          role="dialog"
          aria-modal="true"
          aria-label={copy.ariaLabel}
          style={rootStyle}
          onPointerDown={onPointerDown}
        >
          <div className="cfi-desk" aria-hidden="true">
            <i className="cfi-mark cfi-mark-tl" />
            <i className="cfi-mark cfi-mark-tr" />
            <i className="cfi-mark cfi-mark-bl" />
            <i className="cfi-mark cfi-mark-br" />
          </div>

          <div className="cfi-stage" aria-hidden="true">
            <div className="cfi-drift">
              <div className="cfi-shake">
                {/* 1 — the seal */}
                <div className="cfi-seal-hero">
                  <div className="cfi-seal-pulse">
                    <SealGraphic ring={copy.sealRing} draw />
                  </div>
                  <i className="cfi-shock" />
                </div>

                {/* 2 — the folder: back, then the letter inside it, then the cover on top */}
                <div className="cfi-rig cfi-folder-back">
                  <div className="cfi-folder-body" />
                  <i className="cfi-folder-pocket" />
                </div>

                <div className="cfi-letter-wrap">
                  <div className="cfi-ground" />
                  <div className="cfi-letter">
                    {/* Panel A — masthead */}
                    <div className="cfi-panel cfi-pa">
                      <div className="cfi-face cfi-front cfi-ga">
                        <div className="cfi-paper" />
                        <div className="cfi-mast">
                          <SealGraphic detail="mini" className="cfi-mast-seal" />
                          <div className="cfi-mast-words">
                            <Line i={0} className="cfi-wordmark">
                              {copy.wordmark}
                            </Line>
                            <Line i={1} className="cfi-office">
                              {copy.office}
                            </Line>
                          </div>
                          <div className="cfi-mast-code">
                            <Line i={0}>{copy.formCode}</Line>
                            <Line i={1}>{copy.revision}</Line>
                          </div>
                        </div>
                        <i className="cfi-rule cfi-rule-a" />
                        <i className="cfi-rule cfi-rule-b" />
                        <div className="cfi-eyebrow">
                          <Line i={2}>
                            <b className="cfi-sq" />
                            {copy.eyebrow}
                          </Line>
                          <Line i={3} className="cfi-recipient">
                            {copy.recipient}
                          </Line>
                        </div>
                        <div className="cfi-due">
                          <Line i={3} className="cfi-label">
                            {copy.dueLabel}
                          </Line>
                          <Line i={4} className="cfi-due-value">
                            {copy.dueValue}
                          </Line>
                        </div>
                        <div className="cfi-shade cfi-shade-a" />
                      </div>

                      {/* Panel B — headline */}
                      <div className="cfi-panel cfi-pb">
                        <div className="cfi-face cfi-front cfi-gb">
                          <div className="cfi-paper" />
                          <h1 className="cfi-headline">
                            <Line i={0}>{copy.headline[0]}</Line>
                            <Line i={1}>
                              <em>{copy.headline[1]}</em>
                            </Line>
                          </h1>
                          <div className="cfi-shade cfi-shade-b" />
                        </div>
                        <div className="cfi-face cfi-back">
                          <div className="cfi-paper" />
                          <div className="cfi-shade cfi-shade-back" />
                        </div>

                        {/* Panel C — signature block */}
                        <div className="cfi-panel cfi-pc">
                          <div className="cfi-face cfi-front cfi-gc">
                            <div className="cfi-paper" />
                            <div className="cfi-sign">
                              <div className="cfi-sign-row">
                                <Line i={0} className="cfi-label">
                                  {copy.signLabel}
                                </Line>
                                <i className="cfi-sign-line" />
                              </div>
                              <div className="cfi-sign-row cfi-sign-row-short">
                                <Line i={1} className="cfi-label">
                                  {copy.dateLabel}
                                </Line>
                                <i className="cfi-sign-line" />
                              </div>
                            </div>
                            <p className="cfi-fine">
                              <Line i={3}>{copy.finePrint}</Line>
                            </p>
                            <div className="cfi-shade cfi-shade-c" />
                          </div>
                          <div className="cfi-face cfi-back">
                            <div className="cfi-paper" />
                            <div className="cfi-shade cfi-shade-back" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="cfi-rig cfi-folder-cover">
                  <div className="cfi-hinge">
                    <div className="cfi-cface cfi-cfront">
                      <div className="cfi-kraft" />
                      <i className="cfi-tab">
                        <span>{copy.tabLabel}</span>
                      </i>
                      <i className="cfi-score" />
                      <div className="cfi-emblem">
                        <SealGraphic ring={copy.sealRing} />
                      </div>
                      <span className="cfi-folder-code">CF-06</span>
                      <span className="cfi-folder-caption">{copy.folderCaption}</span>
                      <svg className="cfi-ring-stain" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
                        <defs>
                          <filter id="cfi-stain-f" x="-20%" y="-20%" width="140%" height="140%">
                            <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="8" result="n" />
                            <feDisplacementMap in="SourceGraphic" in2="n" scale="6" xChannelSelector="R" yChannelSelector="G" />
                          </filter>
                        </defs>
                        <g filter="url(#cfi-stain-f)" fill="none">
                          <circle cx="50" cy="50" r="33" stroke="#5a3514" strokeOpacity=".34" strokeWidth="3.2" />
                          <circle cx="51" cy="51" r="30.5" stroke="#5a3514" strokeOpacity=".14" strokeWidth="1.6" />
                        </g>
                      </svg>
                      <div className="cfi-cshade cfi-cshade-front" />
                    </div>
                    <div className="cfi-cface cfi-cback">
                      <div className="cfi-kraft cfi-kraft-in" />
                      <i className="cfi-score cfi-score-in" />
                      <div className="cfi-cshade cfi-cshade-back" />
                    </div>
                  </div>
                </div>

                {/* 3 — the clip, the stamp, the ink */}
                <div className="cfi-clip-pos">
                  <div className="cfi-clip">
                    <svg viewBox="0 0 24 56" aria-hidden="true" focusable="false">
                      <path
                        d="M 8 40 L 8 10 a 6 6 0 0 1 12 0 L 20 44 a 8 8 0 0 1 -16 0 L 4 14"
                        fill="none"
                        stroke="#6f7278"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M 8 40 L 8 10 a 6 6 0 0 1 12 0 L 20 44 a 8 8 0 0 1 -16 0 L 4 14"
                        fill="none"
                        stroke="#c3c6cb"
                        strokeWidth="0.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        transform="translate(-0.5 -0.5)"
                      />
                    </svg>
                  </div>
                </div>

                <div className="cfi-stamp-pos">
                  <div className="cfi-stamp-fly">
                    <StampGraphic top={copy.stampTop} bottom={copy.stampBottom} className="cfi-stamp-cast" />
                    <div className="cfi-stamp-press">
                      <StampGraphic top={copy.stampTop} bottom={copy.stampBottom} />
                    </div>
                  </div>
                  <div className="cfi-splat">
                    {SPLAT.map((p, i) => (
                      <i key={i} style={v({ '--x': p.x, '--y': p.y, '--s': p.s, '--w': p.d })} />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {skippable && (
            <button ref={skipBtn} type="button" className="cfi-skip" aria-label={copy.skipAria} onClick={skip}>
              <span className="cfi-skip-main">{copy.skip}</span>
              <kbd>Esc</kbd>
              <span className="cfi-skip-note">{copy.skipNote}</span>
            </button>
          )}
        </div>
      )}
    </>
  );
});
