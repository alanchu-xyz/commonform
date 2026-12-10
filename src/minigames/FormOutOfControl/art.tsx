/* Original SVG illustrations for Form Out Of Control. */
import { FORM, SLOT_IDS, SLOT_RECT, type PieceId, type SlotId } from './logic';

const INK = '#17120e';
const RED = '#b3231b';

/** Desk, blotter, coffee ring, paperclip, pencil. */
export function Desk() {
  return (
    <g>
      <rect width="800" height="480" fill="#cdb98a" />
      <g stroke={INK} strokeWidth="1" opacity="0.12">
        <path d="M0 60H800M0 120H800M0 180H800M0 240H800M0 300H800M0 360H800M0 420H800" />
      </g>
      <rect x="14" y="14" width="772" height="452" fill="none" stroke={INK} strokeWidth="2" strokeDasharray="2 8" opacity="0.35" />
      {/* coffee ring */}
      <g transform="translate(640 420)" opacity="0.5">
        <circle r="30" fill="none" stroke="#7a4a24" strokeWidth="5" strokeDasharray="150 40" />
        <circle r="26" fill="none" stroke="#7a4a24" strokeWidth="1.5" />
      </g>
      {/* paperclip */}
      <g transform="translate(60 430) rotate(-20)" fill="none" stroke="#6f6a63" strokeWidth="3.4" strokeLinecap="round">
        <path d="M0 0 H34 a8 8 0 0 0 0 -16 H6 a12 12 0 0 0 0 24 H30" />
      </g>
      {/* pencil */}
      <g transform="translate(150 450) rotate(-6)">
        <rect width="92" height="9" fill="#d9992b" stroke={INK} strokeWidth="2.4" />
        <path d="M92 0 L112 4.5 L92 9 Z" fill="#e8d3a2" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
        <rect width="14" height="9" fill={RED} stroke={INK} strokeWidth="2.4" />
      </g>
    </g>
  );
}

/** The tannoy: how the institution speaks. `speakKey` remounts the arcs to restart the animation. */
export function Tannoy({ speakKey }: { speakKey: number }) {
  return (
    <g transform="translate(40 40)" aria-hidden="true">
      <path d="M0 -10 L26 -22 V22 L0 10 Z" fill="#8c7a3d" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <rect x="-14" y="-12" width="14" height="24" fill="#2a2420" stroke={INK} strokeWidth="3" />
      <path d="M26 -22 L40 -32 V32 L26 22 Z" fill="#c9a24a" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <g key={speakKey} className="frm-arcs" fill="none" stroke={RED} strokeWidth="3" strokeLinecap="round">
        <path d="M50 -14 Q58 0 50 14" />
        <path d="M58 -24 Q72 0 58 24" />
        <path d="M66 -34 Q86 0 66 34" />
      </g>
    </g>
  );
}

/** The form itself, printed on A4-ish paper. */
export function FormPaper() {
  return (
    <g>
      <rect x={FORM.x + 6} y={FORM.y + 7} width={FORM.w} height={FORM.h} fill={INK} opacity="0.2" />
      <rect x={FORM.x} y={FORM.y} width={FORM.w} height={FORM.h} fill="#fffdf6" stroke={INK} strokeWidth="3.4" />
      <rect x={FORM.x} y={FORM.y} width={FORM.w} height="34" fill={RED} />
      <text x={FORM.x + 14} y={FORM.y + 22} fontSize="12" fontWeight="700" className="mono" fill="#fff" letterSpacing="2">
        COMMONFORM
      </text>
      <text x={FORM.x + FORM.w - 14} y={FORM.y + 22} textAnchor="end" fontSize="11" className="mono" fill="#fff" letterSpacing="1">
        27-B/ii
      </text>
      <text x={FORM.x + FORM.w / 2} y={FORM.y + 60} textAnchor="middle" fontSize="15" fontWeight="700" fill={INK} letterSpacing="1">
        APPLICATION TO APPLY
      </text>
      <text x={FORM.x + FORM.w / 2} y={FORM.y + 76} textAnchor="middle" fontSize="9.5" fontStyle="italic" fill={INK}>
        Please complete in blocks. Do not complete in blocks.
      </text>
      <path d={`M${FORM.x + 14} ${FORM.y + 84}H${FORM.x + FORM.w - 14}`} stroke={INK} strokeWidth="1.4" />
      {SLOT_IDS.map((id) => (
        <SlotArt key={id} id={id} />
      ))}
      <text x={FORM.x + FORM.w / 2} y={FORM.y + 422} textAnchor="middle" fontSize="8" className="mono" fill={INK} opacity="0.6" letterSpacing="2">
        FOR OFFICIAL USE ONLY · PAGE 1 OF 1 OF 3
      </text>
    </g>
  );
}

const SLOT_HINT: Record<SlotId, string> = {
  A: 'SECTION A · LEAVE BLANK',
  B: 'SECTION B · SEE SECTION B',
  C: 'SECTION C · APPLICANT USE',
  D: 'SECTION D · NOT APPLICABLE',
};

function SlotArt({ id }: { id: SlotId }) {
  const r = SLOT_RECT[id];
  return (
    <g>
      <rect x={r.x} y={r.y} width={r.w} height={r.h} fill="#f3ecd6" stroke={INK} strokeWidth="1.6" strokeDasharray="6 4" />
      <text x={r.x + 14} y={r.y + 40} fontSize="34" fontWeight="800" fill={RED} opacity="0.85">
        {id}
      </text>
      <text x={r.x + r.w - 10} y={r.y + r.h - 8} textAnchor="end" fontSize="7.5" className="mono" fill={INK} opacity="0.6" letterSpacing="1">
        {SLOT_HINT[id]}
      </text>
    </g>
  );
}

/** A rebellious scrap of paper, ~170x58, origin at centre. */
export function PieceArt({ id, title, sub }: { id: PieceId; title: string; sub: string }) {
  const carbon = id === 'carbon';
  return (
    <g>
      <path d="M-84 -26 L-70 -30 L-56 -25 L-40 -30 L-24 -25 L-8 -30 L8 -25 L24 -30 L40 -25 L56 -30 L72 -25 L86 -29 V30 H-84 Z" fill={INK} opacity="0.2" transform="translate(4 5)" />
      <path
        d="M-84 -26 L-70 -30 L-56 -25 L-40 -30 L-24 -25 L-8 -30 L8 -25 L24 -30 L40 -25 L56 -30 L72 -25 L86 -29 V30 H-84 Z"
        fill={carbon ? '#e2dcc9' : '#fffdf6'}
        stroke={INK}
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <rect x="-84" y="-25" width="8" height="55" fill={RED} />
      <text x="-62" y="-6" fontSize="14" fontWeight="800" fill={INK} letterSpacing="0.6">
        {title}
      </text>
      <text x="-62" y="9" fontSize="10" fontStyle="italic" fill={INK}>
        {sub}
      </text>
      <path d="M-62 19H78" stroke={INK} strokeWidth="1" opacity="0.5" strokeDasharray="2 3" />
      {id === 'signature' && (
        <path d="M-40 19 q8 -14 14 -2 t14 -4 t18 2 q8 -6 14 0" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
      )}
      {carbon && (
        <g opacity="0.45" stroke={INK} strokeWidth="1">
          <path d="M-80 -20 h6 M-80 -14 h6 M-80 -8 h6" />
        </g>
      )}
    </g>
  );
}
