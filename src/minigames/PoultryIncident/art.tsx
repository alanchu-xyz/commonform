/* Original SVG illustrations for the Emergency Poultry Incident. */

export type HenPose = 'sit' | 'alert' | 'walk' | 'peck' | 'salute';

const INK = '#17120e';
const RED = '#b3231b';
const IVORY = '#fffaf0';
const BEAK = '#d9992b';

/**
 * The Hen. Local origin = ground under her feet. Faces LEFT.
 * Poses are driven by CSS (see poultry.css) so reduced-motion can switch them off.
 */
export function Hen({ pose, promoted }: { pose: HenPose; promoted: boolean }) {
  return (
    <g className={`hen hen-${pose}`}>
      <ellipse className="hen-shadow" cx="6" cy="2" rx="62" ry="7" fill={INK} opacity="0.22" />

      {/* legs (hidden while seated) */}
      <g className="hen-legs" stroke={BEAK} strokeWidth="5" strokeLinecap="round" fill="none">
        <g className="hen-leg hen-leg-a">
          <path d="M-12 -20 V-2 M-12 -2 l-9 3 M-12 -2 l0 4 M-12 -2 l9 3" stroke={INK} strokeWidth="8.5" />
          <path d="M-12 -20 V-2 M-12 -2 l-9 3 M-12 -2 l0 4 M-12 -2 l9 3" />
        </g>
        <g className="hen-leg hen-leg-b">
          <path d="M16 -18 V-2 M16 -2 l-9 3 M16 -2 l0 4 M16 -2 l9 3" stroke={INK} strokeWidth="8.5" />
          <path d="M16 -18 V-2 M16 -2 l-9 3 M16 -2 l0 4 M16 -2 l9 3" />
        </g>
      </g>

      <g className="hen-body">
        {/* tail */}
        <g stroke={INK} strokeWidth="3" strokeLinejoin="round" fill="#f1e6c6">
          <path d="M54 -80 C70 -110 82 -116 94 -134 C90 -104 84 -92 66 -66 Z" />
          <path d="M56 -72 C80 -92 96 -92 108 -104 C98 -80 88 -72 66 -56 Z" />
          <path d="M54 -62 C74 -68 90 -62 102 -66 C92 -50 80 -46 62 -46 Z" />
        </g>
        {/* body */}
        <path
          d="M-40 -72 C-54 -52 -46 -26 -14 -16 C14 -8 46 -14 60 -40 C68 -58 62 -80 52 -88 C30 -106 -18 -102 -40 -72 Z"
          fill={IVORY}
          stroke={INK}
          strokeWidth="3.4"
          strokeLinejoin="round"
        />
        {/* breast feather ticks */}
        <g stroke={INK} strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.55">
          <path d="M-36 -58 q4 4 8 0 M-30 -44 q4 4 8 0 M-18 -34 q4 4 8 0 M-38 -70 q3 3 6 0" />
        </g>

        {/* wing */}
        <g className="hen-wing">
          <path
            d="M-6 -80 C18 -94 46 -78 42 -50 C32 -30 4 -32 -10 -48 C-16 -60 -14 -72 -6 -80 Z"
            fill="#efe3c0"
            stroke={INK}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M2 -70 C16 -72 30 -66 34 -54 M-4 -60 C10 -62 22 -56 26 -46 M-6 -50 C4 -50 12 -46 16 -40"
            fill="none"
            stroke={INK}
            strokeWidth="1.8"
            strokeLinecap="round"
            opacity="0.6"
          />
          {promoted && (
            <g transform="translate(26 -62)">
              {/* rank chevrons */}
              <path d="M-7 -2 l7 -6 l7 6 M-7 5 l7 -6 l7 6" fill="none" stroke="#d9992b" strokeWidth="2.6" />
            </g>
          )}
        </g>

        {/* lanyard + ID badge */}
        <g className="hen-badge">
          <path d="M-52 -86 L-26 -50 M-34 -90 L-26 -50" stroke={RED} strokeWidth="3.2" fill="none" />
          <rect x="-40" y="-52" width="24" height="30" rx="2" fill="#fff" stroke={INK} strokeWidth="2" />
          <rect x="-40" y="-52" width="24" height="7" fill={RED} />
          <circle cx="-28" cy="-34" r="5" fill="none" stroke={INK} strokeWidth="1.4" />
          <path d="M-36 -26 h16" stroke={INK} strokeWidth="1.6" />
        </g>
      </g>

      {/* head group (bobs / pecks) */}
      <g className="hen-head">
        <path
          d="M-58 -118 C-62 -136 -48 -140 -48 -124 C-45 -142 -32 -142 -34 -122 C-28 -134 -18 -126 -26 -113 Z"
          fill={RED}
          stroke={INK}
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <circle cx="-46" cy="-102" r="21" fill={IVORY} stroke={INK} strokeWidth="3.4" />
        <path d="M-66 -104 L-90 -97 L-66 -90 Z" fill={BEAK} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M-64 -90 C-70 -76 -56 -72 -57 -86 Z" fill={RED} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        {/* deadpan eye + brow */}
        <circle cx="-54" cy="-105" r="4.4" fill={INK} />
        <circle cx="-55.4" cy="-106.4" r="1.4" fill="#fff" />
        <rect className="hen-lid" x="-59" y="-110" width="10" height="10" fill={IVORY} />
        <path d="M-63 -113 L-47 -109.5" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        {promoted && (
          <g>
            {/* tiny peaked cap */}
            <path d="M-64 -121 C-60 -136 -34 -138 -28 -121 Z" fill={INK} />
            <path d="M-72 -121 H-30" stroke={INK} strokeWidth="4" strokeLinecap="round" />
            <circle cx="-46" cy="-127" r="3.4" fill="#d9992b" />
          </g>
        )}
      </g>
    </g>
  );
}

/** A fluttering sheet. Origin at its centre. ~84 x 108. */
export function SheetArt({ line1, line2 }: { line1: string; line2: string }) {
  return (
    <g>
      <rect x="-40" y="-52" width="84" height="108" fill={INK} opacity="0.18" transform="translate(4 5)" />
      <path d="M-42 -54 H28 L44 -38 V54 H-42 Z" fill="#fffdf6" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M28 -54 V-38 H44" fill="#e9dfc2" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <rect x="-42" y="-54" width="70" height="12" fill={RED} />
      <text x="-37" y="-45" fontSize="8" fontWeight="700" fill="#fff" className="mono" letterSpacing="1">
        COMMONFORM
      </text>
      <text x="-36" y="-25" fontSize="10.5" fontWeight="700" fill={INK}>
        {line1}
      </text>
      <text x="-36" y="-12" fontSize="9" fontStyle="italic" fill={INK}>
        {line2}
      </text>
      <g stroke={INK} strokeWidth="1.2" opacity="0.5">
        <path d="M-36 2H36M-36 12H36M-36 22H20M-36 32H36M-36 42H8" />
      </g>
      <circle cx="26" cy="38" r="9" fill="none" stroke={RED} strokeWidth="1.6" opacity="0.7" />
    </g>
  );
}

/** The Official Stamp. Origin at its centre (handle up, rubber face down). */
export function StampArt() {
  return (
    <g>
      <ellipse cx="0" cy="34" rx="30" ry="6" fill={INK} opacity="0.2" />
      <path d="M-9 -8 C-9 -30 -16 -34 -16 -44 C-16 -54 16 -54 16 -44 C16 -34 9 -30 9 -8 Z" fill="#7a4a24" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M-8 -40 C-4 -46 4 -46 8 -40" fill="none" stroke="#c98a4e" strokeWidth="2.4" strokeLinecap="round" />
      <rect x="-30" y="-8" width="60" height="14" rx="3" fill="#2a211a" stroke={INK} strokeWidth="3" />
      <rect x="-28" y="6" width="56" height="20" rx="2" fill={RED} stroke={INK} strokeWidth="3" />
      <path d="M-20 16 H20" stroke="#fff" strokeWidth="2" opacity="0.5" strokeDasharray="3 3" />
    </g>
  );
}

/** Grain memo. Origin at centre, ~70x46. */
export function GrainMemoArt() {
  return (
    <g>
      <rect x="-34" y="-21" width="70" height="46" fill={INK} opacity="0.18" transform="translate(3 4)" />
      <rect x="-35" y="-23" width="70" height="46" fill="#fffdf6" stroke={INK} strokeWidth="2.4" />
      <rect x="-35" y="-23" width="70" height="10" fill={RED} />
      <text x="-30" y="-15" fontSize="7" fontWeight="700" fill="#fff" className="mono" letterSpacing="1">
        MEMO: LUNCH
      </text>
      <g fill="#d9992b" stroke={INK} strokeWidth="1">
        <ellipse cx="-18" cy="0" rx="4" ry="2.2" transform="rotate(-20 -18 0)" />
        <ellipse cx="-4" cy="6" rx="4" ry="2.2" transform="rotate(25 -4 6)" />
        <ellipse cx="10" cy="-2" rx="4" ry="2.2" transform="rotate(-35 10 -2)" />
        <ellipse cx="22" cy="8" rx="4" ry="2.2" transform="rotate(10 22 8)" />
        <ellipse cx="-12" cy="14" rx="4" ry="2.2" transform="rotate(35 -12 14)" />
      </g>
    </g>
  );
}

/** The office: wall, portrait, clock, notice, desk, IN tray, nest tray, certificate. */
export function Office({ stamped }: { stamped: boolean }) {
  return (
    <g>
      {/* wall */}
      <rect width="800" height="300" fill="#ece1c1" />
      <g stroke={INK} strokeWidth="1" opacity="0.08">
        {Array.from({ length: 21 }).map((_, i) => (
          <path key={i} d={`M${i * 40} 0V300`} />
        ))}
      </g>
      <rect y="262" width="800" height="12" fill="#d9c9a0" stroke={INK} strokeWidth="2" />

      {/* framed portrait of THE DIRECTOR (a very large moustache) */}
      <g transform="translate(120 96)">
        <rect x="-48" y="-62" width="96" height="124" fill="#d9c79b" stroke={INK} strokeWidth="4" />
        <rect x="-38" y="-52" width="76" height="104" fill="#f6efdc" stroke={INK} strokeWidth="2" />
        <circle cx="0" cy="-14" r="22" fill="#fffaf0" stroke={INK} strokeWidth="2.4" />
        <path d="M-24 -4 C-14 -14 -6 -6 0 -9 C6 -6 14 -14 24 -4 C14 4 6 -2 0 -3 C-6 -2 -14 4 -24 -4 Z" fill={INK} />
        <circle cx="-8" cy="-22" r="2.2" fill={INK} />
        <circle cx="8" cy="-22" r="2.2" fill={INK} />
        <path d="M-30 52 C-26 24 -14 14 0 14 C14 14 26 24 30 52 Z" fill={INK} />
        <path d="M-6 14 L0 28 L6 14" fill="#fff" />
        <text x="0" y="46" textAnchor="middle" fontSize="7.5" fill="#fff" className="mono">
          DIRECTOR
        </text>
      </g>

      {/* wall clock — permanently at lunch */}
      <g transform="translate(400 82)">
        <circle r="38" fill="#fffaf0" stroke={INK} strokeWidth="4" />
        <g stroke={INK} strokeWidth="2">
          {Array.from({ length: 12 }).map((_, i) => (
            <path key={i} d="M0 -32V-27" transform={`rotate(${i * 30})`} />
          ))}
        </g>
        <path d="M0 0 L0 -22" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
        <path d="M0 0 L16 -1" stroke={RED} strokeWidth="3" strokeLinecap="round" />
        <circle r="3.4" fill={INK} />
        <text y="60" textAnchor="middle" fontSize="10" className="mono" fill={INK} letterSpacing="2">
          ALWAYS LUNCH
        </text>
      </g>

      {/* notice board */}
      <g transform="translate(676 96)">
        <rect x="-70" y="-60" width="140" height="120" fill="#fffaf0" stroke={INK} strokeWidth="3.4" />
        <rect x="-70" y="-60" width="140" height="22" fill={RED} />
        <text y="-44" textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff" className="mono" letterSpacing="2">
          NOTICE
        </text>
        <text y="-18" textAnchor="middle" fontSize="13" fontWeight="700" fill={INK}>
          THIS IS NOT
        </text>
        <text y="-2" textAnchor="middle" fontSize="13" fontWeight="700" fill={INK}>
          A COOP.
        </text>
        <text y="22" textAnchor="middle" fontSize="9.5" fontStyle="italic" fill={INK}>
          Any feathers found
        </text>
        <text y="35" textAnchor="middle" fontSize="9.5" fontStyle="italic" fill={INK}>
          are a coincidence.
        </text>
        <circle cx="-56" cy="-50" r="0" />
      </g>

      {/* desk */}
      <rect y="290" width="800" height="190" fill="#cdb98a" />
      <rect y="290" width="800" height="14" fill="#dbc99d" stroke={INK} strokeWidth="3" />
      <g stroke={INK} strokeWidth="1" opacity="0.14">
        <path d="M0 330H800M0 372H800M0 418H800M0 460H800" />
      </g>

      {/* IN tray */}
      <g transform="translate(28 326)">
        <path d="M0 0 H160 L148 124 H12 Z" fill="#8a6a3e" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
        <path d="M10 8 H150 L141 114 H19 Z" fill="#2a211a" opacity="0.55" />
        <path d="M0 0 H160" stroke={INK} strokeWidth="3.4" />
        <rect x="42" y="96" width="76" height="22" fill="#fffaf0" stroke={INK} strokeWidth="2.4" />
        <text x="80" y="112" textAnchor="middle" fontSize="13" fontWeight="700" className="mono" fill={RED} letterSpacing="3">
          IN
        </text>
      </g>

      {/* nest / OUTGOING tray the Hen sits on */}
      <g transform="translate(474 404)">
        <path d="M-102 -10 H102 L90 12 H-90 Z" fill="#7a5a30" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
        <g stroke="#d9992b" strokeWidth="2.6" strokeLinecap="round" opacity="0.9">
          <path d="M-80 -8 l14 -9 M-52 -9 l16 -10 M-20 -9 l12 -11 M12 -9 l16 -10 M44 -9 l12 -10 M70 -8 l16 -8" />
        </g>
        <rect x="-34" y="-3" width="68" height="13" fill="#fffaf0" stroke={INK} strokeWidth="2" />
        <text y="8" textAnchor="middle" fontSize="8.5" className="mono" fill={INK} letterSpacing="2">
          OUTGOING
        </text>
      </g>

      {/* LURE ring */}
      <g transform="translate(262 438)">
        <ellipse rx="52" ry="14" fill="none" stroke={RED} strokeWidth="2.6" strokeDasharray="6 5" />
        <text y="4" textAnchor="middle" fontSize="9" className="mono" fill={RED} letterSpacing="2">
          LURE HERE
        </text>
      </g>

      {/* certificate */}
      <g transform="translate(596 306)">
        <rect x="4" y="5" width="176" height="150" fill={INK} opacity="0.18" />
        <rect width="176" height="150" fill="#fffdf6" stroke={INK} strokeWidth="3.4" />
        <rect x="6" y="6" width="164" height="138" fill="none" stroke={INK} strokeWidth="1.2" />
        <text x="88" y="26" textAnchor="middle" fontSize="11" fontWeight="700" className="mono" fill={RED} letterSpacing="1.6">
          NOTICE OF CORRECTION
        </text>
        <path d="M18 33 H158" stroke={INK} strokeWidth="1.2" />
        <text x="88" y="50" textAnchor="middle" fontSize="10.5" fill={INK}>
          The Hen is hereby
        </text>
        <text x="88" y="66" textAnchor="middle" fontSize="14" fontWeight="700" fill={INK} letterSpacing="2">
          DEMOTED.
        </text>
        <text x="88" y="84" textAnchor="middle" fontSize="9" fontStyle="italic" fill={INK}>
          Effective on stamping.
        </text>
        <rect x="46" y="96" width="84" height="38" fill="none" stroke={INK} strokeWidth="1.4" strokeDasharray="4 3" />
        {!stamped && (
          <text x="88" y="118" textAnchor="middle" fontSize="8.5" className="mono" fill={INK} opacity="0.55" letterSpacing="1">
            STAMP HERE
          </text>
        )}
        {stamped && (
          <g className="poultry-mark">
            <g transform="translate(88 116) rotate(-9)">
              <rect x="-62" y="-20" width="124" height="40" fill="none" stroke={RED} strokeWidth="4" rx="3" />
              <text y="8" textAnchor="middle" fontSize="23" fontWeight="800" className="mono" fill={RED} letterSpacing="3">
                PROMOTED
              </text>
            </g>
          </g>
        )}
      </g>
    </g>
  );
}
