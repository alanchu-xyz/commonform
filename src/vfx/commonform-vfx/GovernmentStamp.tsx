import { useEffect, useId, useState, type CSSProperties, type RefObject } from 'react';
import { createTimers, cx, hash01, jolt, usePrefersReducedMotion, useLatestRef } from './shared';

export interface GovernmentStampProps {
  /** Main stamp word(s). For `seal`, use "\n" to force a line break. */
  text: string;
  /** Small line (rect: above text; seal: runs around the ring). */
  subtext?: string;
  /** Small serial line under the main text, e.g. "No. 000417". */
  code?: string;
  tone?: 'red' | 'ink';
  shape?: 'rect' | 'seal';
  /** Final resting angle in degrees. Default -6 (rect) / 9 (seal). */
  rotation?: number;
  /** CSS width: number = px, or any CSS length ("30cqw", "40%"). Height follows the shape's aspect ratio. */
  size?: number | string;
  /** Strike when true; set false to reset (hidden) for a replay. Default true. */
  play?: boolean;
  delayMs?: number;
  durationMs?: number;
  /** Element to physically jolt on impact (the form, the desk, the certificate). */
  joltTarget?: RefObject<HTMLElement | null>;
  onImpact?: () => void;
  onComplete?: () => void;
  className?: string;
  style?: CSSProperties;
}

type StampState = 'idle' | 'striking' | 'done';

/** Fraction of the strike at which the stamp meets paper (keep in sync with CSS keyframes: 42%). */
const IMPACT_AT = 0.42;

/**
 * Rubber government stamp: descends with shadow, hits with compression + twist,
 * rebounds, settles; distressed ink, bleed, spatter and a paper shock ring.
 */
export function GovernmentStamp(props: GovernmentStampProps) {
  const {
    text,
    subtext,
    code,
    tone = 'red',
    shape = 'rect',
    size = shape === 'seal' ? 160 : 240,
    play = true,
    delayMs = 0,
    durationMs = 900,
    className,
    style,
  } = props;
  const rotation = props.rotation ?? (shape === 'seal' ? 9 : -6);
  const reduced = usePrefersReducedMotion();
  const live = useLatestRef(props);
  const [state, setState] = useState<StampState>('idle');
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const dur = reduced ? 260 : durationMs;

  useEffect(() => {
    if (!play) {
      setState('idle');
      return;
    }
    const timers = createTimers();
    timers.at(delayMs, () => setState('striking'));
    timers.at(delayMs + dur * (reduced ? 0.5 : IMPACT_AT), () => {
      if (!reduced) jolt(live.current.joltTarget?.current);
      live.current.onImpact?.();
    });
    timers.at(delayMs + dur, () => {
      setState('done');
      live.current.onComplete?.();
    });
    return () => timers.clear();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [play, delayMs, dur, reduced]);

  const seedN = Math.floor(hash01(text.length * 13.7 + (subtext?.length ?? 0)) * 90) + 1;
  const rough = `cf-rough-${uid}`;
  const bleed = `cf-bleed-${uid}`;
  const art = `cf-art-${uid}`;
  const ringPath = `cf-ring-${uid}`;

  const vars = {
    '--cf-stamp-rot': `${rotation}deg`,
    '--cf-stamp-dur': `${dur}ms`,
    width: typeof size === 'number' ? `${size}px` : size,
    ...style,
  } as CSSProperties;

  const label = [text.replace(/\n/g, ' '), subtext, code].filter(Boolean).join(' — ');

  return (
    <span
      className={cx('cf-stamp', `cf-stamp--${tone}`, `cf-stamp--${shape}`, `is-${state}`, reduced && 'is-reduced', className)}
      style={vars}
      role="img"
      aria-label={label}
      aria-hidden={state === 'idle' ? true : undefined}
    >
      <span className="cf-stamp__shadow" />
      <span className="cf-stamp__shock" />
      <span className="cf-stamp__body">
        <svg
          className="cf-stamp__svg"
          viewBox={shape === 'seal' ? '0 0 200 200' : '0 0 300 120'}
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          focusable="false"
        >
          <defs>
            <filter id={rough} x="-5%" y="-5%" width="110%" height="110%">
              <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={seedN} result="n" />
              <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3 2.35" result="speck" />
              <feComposite in="SourceGraphic" in2="speck" operator="in" result="inked" />
              <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="1" seed={seedN + 7} result="w" />
              <feDisplacementMap in="inked" in2="w" scale="3.2" xChannelSelector="R" yChannelSelector="G" />
            </filter>
            <filter id={bleed} x="-10%" y="-10%" width="120%" height="120%">
              <feGaussianBlur stdDeviation="2.2" />
            </filter>
            {shape === 'seal' ? (
              <>
                <path id={ringPath} d="M100,100 m-67,0 a67,67 0 1,1 134,0 a67,67 0 1,1 -134,0" />
                <g id={art}>
                  <circle cx="100" cy="100" r="93" fill="none" stroke="currentColor" strokeWidth="6" />
                  <circle cx="100" cy="100" r="83" fill="none" stroke="currentColor" strokeWidth="1.8" />
                  <circle cx="100" cy="100" r="51" fill="none" stroke="currentColor" strokeWidth="1.8" />
                  <text className="cf-stamp__ring-text" fontSize="13.5">
                    <textPath href={`#${ringPath}`} startOffset="0" textLength="415" lengthAdjust="spacing">
                      {`★ ${(subtext ?? 'DEPARTMENT OF PERSONHOOD').toUpperCase()} ★ ${(code ?? 'OFFICIAL').toUpperCase()} `}
                    </textPath>
                  </text>
                  <SealCenter text={text} />
                </g>
              </>
            ) : (
              <g id={art}>
                <rect x="5" y="5" width="290" height="110" rx="7" fill="none" stroke="currentColor" strokeWidth="7" />
                <rect x="15" y="15" width="270" height="90" rx="3" fill="none" stroke="currentColor" strokeWidth="1.8" />
                {subtext && (
                  <text x="150" y="33" textAnchor="middle" className="cf-stamp__small" fontSize="11.5" textLength={Math.min(250, subtext.length * 8.5)} lengthAdjust="spacing">
                    {subtext.toUpperCase()}
                  </text>
                )}
                <text
                  x="150"
                  y={subtext || code ? 77 : 78}
                  textAnchor="middle"
                  className="cf-stamp__main"
                  fontSize={subtext || code ? 44 : 54}
                  textLength={Math.min(252, Math.max(120, text.length * 30))}
                  lengthAdjust="spacingAndGlyphs"
                >
                  {text.toUpperCase()}
                </text>
                {code && (
                  <text x="150" y="98" textAnchor="middle" className="cf-stamp__small" fontSize="10.5">
                    {code.toUpperCase()}
                  </text>
                )}
              </g>
            )}
          </defs>
          <use href={`#${art}`} className="cf-stamp__bleed" filter={`url(#${bleed})`} />
          <use href={`#${art}`} className="cf-stamp__ink" filter={`url(#${rough})`} />
        </svg>
      </span>
      <span className="cf-stamp__spatter" aria-hidden="true">
        {SPATTER.map((s, i) => (
          <i key={i} style={{ '--a': `${s[0]}deg`, '--r': `${s[1]}%`, '--s': `${s[2]}px` } as CSSProperties} />
        ))}
      </span>
    </span>
  );
}

// [angle, distance % of stamp width, dot size]
const SPATTER: Array<[number, number, number]> = [
  [-24, 58, 3], [12, 62, 2], [38, 55, 4], [96, 46, 2], [158, 60, 3], [196, 57, 2], [232, 52, 3], [300, 61, 2],
];

function SealCenter({ text }: { text: string }) {
  const lines = text.includes('\n')
    ? text.split('\n')
    : text.length > 9 && text.includes(' ')
      ? [text.slice(0, text.lastIndexOf(' ', Math.ceil(text.length / 2) + 2)), text.slice(text.lastIndexOf(' ', Math.ceil(text.length / 2) + 2) + 1)]
      : [text];
  const fs = lines.length > 1 ? 19 : 24;
  const startY = 100 - ((lines.length - 1) * fs * 1.05) / 2 + fs * 0.36;
  return (
    <>
      <text x="100" y={startY - fs * 1.45} textAnchor="middle" fontSize="11" className="cf-stamp__small">{'★ ★ ★'}</text>
      {lines.map((l, i) => (
        <text
          key={i}
          x="100"
          y={startY + i * fs * 1.05}
          textAnchor="middle"
          className="cf-stamp__main"
          fontSize={fs}
          textLength={Math.min(88, Math.max(36, l.length * fs * 0.62))}
          lengthAdjust="spacingAndGlyphs"
        >
          {l.toUpperCase()}
        </text>
      ))}
    </>
  );
}

export default GovernmentStamp;
