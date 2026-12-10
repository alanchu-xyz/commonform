/* Original SVG illustrations for Emotional Baggage. All items are centred on (0,0), feet at y≈+38. */
import type { ItemId } from './logic';

const INK = '#17120e';
const RED = '#b3231b';
const IVORY = '#fffaf0';
const BRASS = '#c9a24a';

function WeightTag({ w }: { w: number }) {
  const neg = w < 0;
  return (
    <g transform="translate(24 -32) rotate(8) scale(1.25)">
      <path d="M-14 -9 H12 L18 0 L12 9 H-14 Z" fill={IVORY} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <circle cx="12" cy="0" r="1.8" fill={INK} />
      <text x="-1" y="4.4" textAnchor="middle" fontSize="12" fontWeight="800" className="mono" fill={neg ? RED : INK}>
        {neg ? '−' : ''}
        {Math.abs(w)}U
      </text>
    </g>
  );
}

const Suitcase = () => (
  <g>
    <path d="M-16 -24 V-34 Q-16 -40 -10 -40 H10 Q16 -40 16 -34 V-24" fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
    <rect x="-40" y="-26" width="80" height="62" rx="7" fill="#9a6a38" stroke={INK} strokeWidth="3.4" />
    <path d="M-40 -2 H40" stroke={INK} strokeWidth="2.6" opacity="0.6" />
    <rect x="-14" y="-8" width="28" height="12" rx="2" fill={BRASS} stroke={INK} strokeWidth="2.4" />
    <rect x="-3" y="-5" width="6" height="6" fill={INK} />
    {[-30, 30].map((x) => (
      <g key={x}>
        <rect x={x - 5} y="-26" width="10" height="62" fill="#6e4720" stroke={INK} strokeWidth="2.2" />
        <circle cx={x} cy="-16" r="2" fill={BRASS} />
        <circle cx={x} cy="26" r="2" fill={BRASS} />
      </g>
    ))}
    {/* sticker */}
    <g transform="translate(-18 18) rotate(-10)">
      <circle r="12" fill={IVORY} stroke={RED} strokeWidth="2.4" />
      <text y="4" textAnchor="middle" fontSize="10.5" fontWeight="800" className="mono" fill={RED}>
        2014
      </text>
    </g>
  </g>
);

const Grudge = () => (
  <g>
    <path d="M-17 -8 C-30 -36 -16 -42 0 -42 C16 -42 30 -36 17 -8" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" />
    <path d="M-17 -8 C-30 -36 -16 -42 0 -42 C16 -42 30 -36 17 -8" fill="none" stroke="#3a312a" strokeWidth="3.2" strokeLinecap="round" />
    <circle cx="0" cy="12" r="27" fill="#2a2420" stroke={INK} strokeWidth="3.4" />
    <path d="M-16 0 C-12 -8 -4 -12 4 -12" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.28" />
    <rect x="-19" y="9" width="38" height="12" fill={RED} />
    <text y="18.4" textAnchor="middle" fontSize="8.4" fontWeight="800" className="mono" fill="#fff" letterSpacing="1">
      GRUDGE
    </text>
    <path d="M-27 12 a27 27 0 0 0 54 0" fill="none" stroke={INK} strokeWidth="1.2" opacity="0.4" />
  </g>
);

const FearBox = () => (
  <g>
    <path d="M-38 -22 L0 -34 L38 -22 L38 34 L-38 34 Z" fill="#c8a574" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
    <path d="M-38 -22 L0 -10 L38 -22 M0 -10 V34" fill="none" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
    <path d="M-6 -33 L6 -29 V-10 L-6 -13 Z" fill="#e7d9b5" stroke={INK} strokeWidth="1.6" opacity="0.9" />
    {/* speech-bubble sticker */}
    <g transform="translate(-14 14)">
      <path d="M-18 -11 H18 V8 H4 L-6 15 L-8 8 H-18 Z" fill={IVORY} stroke={RED} strokeWidth="2.4" strokeLinejoin="round" />
      <text y="3" textAnchor="middle" fontSize="12" fontWeight="800" className="mono" fill={RED}>
        !!
      </text>
    </g>
    <text x="22" y="26" textAnchor="middle" fontSize="6.4" fontWeight="700" className="mono" fill={INK} transform="rotate(-6 22 26)">
      FRAGILE
    </text>
  </g>
);

const Dread = () => (
  <g>
    <path d="M-36 -26 H34 C42 -26 44 -18 36 -14 H22 C20 -6 18 2 24 10 H32 V20 H-30 V10 H-22 C-16 2 -18 -6 -22 -14 H-30 C-40 -14 -42 -26 -36 -26 Z" fill="#4a423b" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
    <rect x="-38" y="20" width="74" height="16" rx="2" fill="#2a2420" stroke={INK} strokeWidth="3" />
    <path d="M-30 -20 H28" stroke="#fff" strokeWidth="2.4" opacity="0.22" strokeLinecap="round" />
    {/* taped calendar page */}
    <g transform="translate(-6 -8) rotate(-5)">
      <rect x="-14" y="-16" width="28" height="30" fill={IVORY} stroke={INK} strokeWidth="2" />
      <rect x="-14" y="-16" width="28" height="9" fill={RED} />
      <text y="-9" textAnchor="middle" fontSize="7" fontWeight="800" className="mono" fill="#fff">
        SUN
      </text>
      <text y="8" textAnchor="middle" fontSize="17" fontWeight="800" fill={INK}>
        7
      </text>
      <rect x="-9" y="-19" width="18" height="6" fill="#e8d9a7" opacity="0.85" stroke="none" transform="rotate(-4)" />
    </g>
  </g>
);

const Hope = () => (
  <g>
    <path d="M0 8 C-6 18 6 24 0 38" fill="none" stroke={INK} strokeWidth="1.8" />
    <ellipse cx="0" cy="-18" rx="23" ry="28" fill={RED} stroke={INK} strokeWidth="3.4" />
    <path d="M-5 9 L0 15 L5 9 Z" fill={RED} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
    <path d="M-14 -30 C-17 -22 -16 -14 -12 -8" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" opacity="0.55" />
    <g transform="translate(0 -18)">
      <path d="M-11 -4 L0 -12 L11 -4 V8 H-11 Z" fill="none" stroke={IVORY} strokeWidth="2.4" strokeLinejoin="round" opacity="0.9" />
    </g>
  </g>
);

export function ItemArt({ id, weight }: { id: ItemId; weight: number }) {
  return (
    <g>
      {id === 'feelings' && <Suitcase />}
      {id === 'grudge' && <Grudge />}
      {id === 'fear' && <FearBox />}
      {id === 'dread' && <Dread />}
      {id === 'hope' && <Hope />}
      <WeightTag w={weight} />
    </g>
  );
}

/** Brass dish with chains. Origin = beam end (hanging point). Dish top at y = CHAIN (110). */
export function Pan({ side }: { side: 'ref' | 'player' }) {
  return (
    <g>
      <path d="M0 0 L-84 108 M0 0 L84 108 M0 0 V108" stroke={INK} strokeWidth="3" fill="none" />
      <circle r="7" fill={BRASS} stroke={INK} strokeWidth="3" />
      <path d="M-96 108 H96 C88 142 44 152 0 152 C-44 152 -88 142 -96 108 Z" fill={BRASS} stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
      <ellipse cx="0" cy="108" rx="96" ry="7" fill="#e6c97f" stroke={INK} strokeWidth="3" />
      <path d="M-70 126 C-40 134 -20 136 0 136" fill="none" stroke="#fff" strokeWidth="3" opacity="0.4" strokeLinecap="round" />
      {side === 'ref' && (
        <g transform="translate(0 106)">
          {/* the reference weight: a very serious brass weight */}
          <path d="M-10 -52 Q-10 -62 0 -62 Q10 -62 10 -52" fill="none" stroke={INK} strokeWidth="4.4" />
          <path d="M-14 -50 H14 L34 -4 H-34 Z" fill="#8c7a3d" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
          <rect x="-36" y="-4" width="72" height="8" fill="#6f6030" stroke={INK} strokeWidth="3" />
          <text y="-17" textAnchor="middle" fontSize="22" fontWeight="800" className="mono" fill={IVORY} stroke={INK} strokeWidth="0.6">
            20
          </text>
          <text y="-3.4" textAnchor="middle" fontSize="6.5" className="mono" fill={IVORY} letterSpacing="1.4">
            UNITS
          </text>
        </g>
      )}
    </g>
  );
}

export function Sandwich() {
  return (
    <g>
      <ellipse cx="0" cy="26" rx="38" ry="7" fill={INK} opacity="0.18" />
      <path d="M-34 8 C-34 -14 34 -14 34 8 Z" fill="#d9a550" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M-36 8 q6 8 12 0 t12 0 t12 0 t12 0 t12 0 t12 0" fill="#7fa04a" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <rect x="-34" y="12" width="68" height="7" fill="#d9a550" stroke={INK} strokeWidth="3" rx="2" />
      <rect x="-34" y="19" width="68" height="4" fill={RED} stroke={INK} strokeWidth="2.4" />
      <path d="M-34 23 H34 V28 Q0 34 -34 28 Z" fill="#d9a550" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M-20 -6 L0 -8" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" opacity="0.5" />
    </g>
  );
}

export function ScaleBody() {
  return (
    <g>
      {/* counter */}
      <rect width="800" height="480" fill="#ece1c1" />
      <g stroke={INK} strokeWidth="1" opacity="0.08">
        {Array.from({ length: 21 }).map((_, i) => (
          <path key={i} d={`M${i * 40} 0V392`} />
        ))}
      </g>
      <rect y="392" width="800" height="88" fill="#cdb98a" />
      <rect y="392" width="800" height="9" fill="#dbc99d" stroke={INK} strokeWidth="3" />
      <text x="400" y="472" textAnchor="middle" fontSize="9" className="mono" fill={INK} opacity="0.55" letterSpacing="4">
        BAGGAGE CLAIM · NO CLAIM WILL BE UPHELD
      </text>

      {/* plinth + column */}
      <path d="M296 392 L312 366 H488 L504 392 Z" fill="#8c7a3d" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
      <path d="M382 366 L388 150 H412 L418 366 Z" fill="#a8923f" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
      <path d="M392 358 L396 160" stroke="#fff" strokeWidth="3" opacity="0.3" strokeLinecap="round" />
    </g>
  );
}

export function Dial({ total }: { total: number }) {
  return (
    <g transform="translate(400 262)">
      <circle r="42" fill={IVORY} stroke={INK} strokeWidth="4" />
      <circle r="35" fill="none" stroke={INK} strokeWidth="1" opacity="0.4" />
      {Array.from({ length: 13 }).map((_, i) => (
        <path key={i} d={i % 3 === 0 ? 'M0 -35V-27' : 'M0 -35V-31'} stroke={INK} strokeWidth={i % 3 === 0 ? 2.4 : 1.4} transform={`rotate(${-120 + i * 20})`} />
      ))}
      <path d="M-4 -35 H4 V-27 H-4 Z" fill={RED} transform="rotate(0)" opacity="0.9" />
      <text y="22" textAnchor="middle" fontSize="19" fontWeight="800" className="mono" fill={total > 22 ? RED : INK}>
        {total}
      </text>
      <text y="33" textAnchor="middle" fontSize="6" className="mono" fill={INK} letterSpacing="2">
        UNITS
      </text>
    </g>
  );
}
