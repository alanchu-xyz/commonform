import { useId, type CSSProperties } from 'react';

export interface SealGraphicProps {
  /** Text set on the outer ring. Fills the circumference automatically. */
  ring?: string;
  /** `full` = engraved seal with ring text and rosette; `mini` = letterhead mark. */
  detail?: 'full' | 'mini';
  /** Adds the stroke-draw / rosette-bloom classes used by the opening. */
  draw?: boolean;
  className?: string;
}

const RING_R = 78;
const RING_LEN = 2 * Math.PI * RING_R;

const idx = (i: number) => ({ '--i': i }) as CSSProperties;

/**
 * The Commonform institutional seal. Strokes use `currentColor`, so the same artwork is ivory on the
 * desk and ink on the folder. The "C" with an empty checkbox is the whole joke of the brand in one mark.
 */
export function SealGraphic({
  ring = 'COMMONFORM • OFFICE OF NECESSARY PAPERWORK • IN TRIPLICATE • ',
  detail = 'full',
  draw = false,
  className,
}: SealGraphicProps) {
  const pathId = 'cfi-ring-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const d = draw ? ' cfi-draw' : '';
  const full = detail === 'full';

  return (
    <svg
      className={['cfi-seal-svg', className].filter(Boolean).join(' ')}
      viewBox="-100 -100 200 200"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <path id={pathId} d={`M 0 ${-RING_R} A ${RING_R} ${RING_R} 0 1 1 -0.01 ${-RING_R}`} />
      </defs>

      {/* outer double ring */}
      <circle className={'cfi-s-ring' + d} style={idx(0)} r="96" pathLength={1} strokeWidth={full ? 2.4 : 5} />
      <circle className={'cfi-s-ring' + d} style={idx(1)} r="90.5" pathLength={1} strokeWidth={full ? 0.7 : 0} />

      {full && (
        <>
          {/* ring lettering */}
          <g className={'cfi-s-text' + (draw ? ' cfi-s-text-in' : '')}>
            <text className="cfi-s-ringtext">
              <textPath href={`#${pathId}`} textLength={RING_LEN - 3} lengthAdjust="spacing">
                {ring}
              </textPath>
            </text>
          </g>

          {/* tick ring (72 engraved ticks) */}
          <circle className={'cfi-s-ticks' + (draw ? ' cfi-s-fade' : '')} r="62" strokeDasharray="1.1 4.18" />
          <circle className={'cfi-s-ring' + d} style={idx(2)} r="66.5" pathLength={1} strokeWidth="1.1" />
          <circle className={'cfi-s-ring' + d} style={idx(3)} r="57" pathLength={1} strokeWidth="0.7" />

          {/* guilloché rosette */}
          <g className={'cfi-s-rosette' + (draw ? ' cfi-s-bloom' : '')}>
            {Array.from({ length: 14 }, (_, k) => (
              <ellipse key={k} rx="46" ry="17.5" transform={`rotate(${(k * 180) / 14})`} />
            ))}
          </g>
        </>
      )}

      {/* emblem: a C, and a checkbox that has not been checked */}
      <g className="cfi-s-emblem">
        <path
          className={'cfi-s-c' + d}
          style={idx(4)}
          d="M 16.35 -14.72 A 22 22 0 1 0 16.35 14.72"
          pathLength={1}
          strokeWidth={full ? 6.4 : 9}
        />
        <rect
          className={'cfi-s-box' + (draw ? ' cfi-s-pop' : '')}
          x="-1.5"
          y="-5.5"
          width="11"
          height="11"
          strokeWidth={full ? 2.2 : 3.2}
        />
      </g>
    </svg>
  );
}
