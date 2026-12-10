// CHICKEN INTEGRATION POINT.
// This is a simple placeholder. Replace the whole file with the real chicken component as long as it
// keeps this contract: default export, accepts ChickenProps, sizes itself to `size` px (square-ish box),
// faces right by default, and is purely decorative unless `label` is given.
import type { CSSProperties } from 'react'

export type ChickenPose = 'idle' | 'walk' | 'peck' | 'sit' | 'flap' | 'stare'
export interface ChickenProps {
  pose?: ChickenPose
  size?: number
  flip?: boolean // face left
  className?: string
  style?: CSSProperties
  label?: string // accessible name; omit for decorative
}

export default function Chicken({ pose = 'idle', size = 72, flip = false, className = '', style, label }: ChickenProps) {
  return (
    <svg
      viewBox="0 0 80 80"
      width={size}
      height={size}
      className={`chk chk-${pose} ${className}`}
      style={{ transform: flip ? 'scaleX(-1)' : undefined, ...style }}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <g className="chk-legs" stroke="#15171c" strokeWidth="2.6" strokeLinecap="round" fill="none">
        <path className="leg l1" d="M34 60 L34 73 M29 73 H39" />
        <path className="leg l2" d="M47 60 L47 73 M42 73 H52" />
      </g>
      <g className="chk-body" stroke="#15171c" strokeWidth="2.4" strokeLinejoin="round">
        <path d="M17 38 C 5 30, 6 15, 14 11 C 14 21, 21 26, 26 30 Z" fill="#fffdf5" />
        <ellipse cx="40" cy="46" rx="23" ry="17" fill="#fffdf5" />
        <path className="chk-wing" d="M27 44 C 33 37, 46 39, 49 50 C 40 57, 29 54, 27 44 Z" fill="#ebe3c6" />
        <g className="chk-head">
          <path d="M51 38 C 50 24, 57 15, 64 19 C 71 24, 68 35, 60 40 Z" fill="#fffdf5" />
          <path d="M57 18 C 55 11, 60 9, 61 14 C 62 8, 67 9, 65 16 C 69 13, 72 17, 67 21 Z" fill="#bf2a24" />
          <path d="M68 25 L77 28.5 L68 32 Z" fill="#15171c" />
          <path d="M66 33 C 69 40, 63 42, 62 35 Z" fill="#bf2a24" />
          <circle cx="63" cy="26" r="1.9" fill="#15171c" stroke="none" />
        </g>
      </g>
    </svg>
  )
}
