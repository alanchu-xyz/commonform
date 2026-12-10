import { useId } from 'react';

export interface StampGraphicProps {
  top?: string;
  bottom?: string;
  className?: string;
}

/**
 * The rubber stamp art. Both lines are forced to the same width with `textLength`, so the stamp keeps its
 * shape whichever heavy sans the visitor's machine falls back to. The distress filter is applied once;
 * the browser caches the result, and the flight is a pure transform on top of it.
 */
export function StampGraphic({ top = 'ACTION', bottom = 'REQUIRED', className }: StampGraphicProps) {
  const fid = 'cfi-ink-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return (
    <svg
      className={['cfi-stamp-svg', className].filter(Boolean).join(' ')}
      viewBox="0 0 640 330"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <filter id={fid} x="-2%" y="-3%" width="104%" height="106%" colorInterpolationFilters="sRGB">
          {/* wobble the edges like pressed rubber */}
          <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="4" result="warp" />
          <feDisplacementMap in="SourceGraphic" in2="warp" scale="4" xChannelSelector="R" yChannelSelector="G" result="wob" />
          {/* starved-ink speckle */}
          <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="2" seed="11" result="grain" />
          <feColorMatrix
            in="grain"
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -15 0 0 0 10.4"
            result="holes"
          />
          {/* uneven ink load across the face */}
          <feTurbulence type="fractalNoise" baseFrequency="0.011 0.02" numOctaves="2" seed="21" result="blot" />
          <feColorMatrix
            in="blot"
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2.4 0 0 0 2.35"
            result="load"
          />
          <feComposite in="holes" in2="load" operator="arithmetic" k1="1" k2="0" k3="0" k4="0" result="mask" />
          <feComposite in="wob" in2="mask" operator="in" />
        </filter>
      </defs>

      <g filter={`url(#${fid})`} fill="none" stroke="currentColor">
        <rect x="10" y="10" width="620" height="310" rx="14" strokeWidth="16" />
        <rect x="36" y="36" width="568" height="258" rx="5" strokeWidth="3.5" />
        <line x1="62" y1="178" x2="578" y2="178" strokeWidth="3" />
        <g fill="currentColor" stroke="none" className="cfi-stamp-words">
          <text x="60" y="158" fontSize="134" textLength="520" lengthAdjust="spacingAndGlyphs">
            {top}
          </text>
          <text x="60" y="268" fontSize="98" textLength="520" lengthAdjust="spacingAndGlyphs">
            {bottom}
          </text>
        </g>
      </g>
    </svg>
  );
}
