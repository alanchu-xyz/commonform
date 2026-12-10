import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import type { MiniGameProps } from '../types';
import { GameFrame } from '../shared/GameFrame';
import { useMiniGame } from '../shared/useMiniGame';
import { capture, clamp, toStage, type Pt } from '../shared/svg';
import { Desk, FormPaper, PieceArt, Tannoy } from './art';
import {
  FINAL_SUMMARY,
  FORM,
  H,
  PIECES,
  SKIP_SUMMARY,
  SLOT_IDS,
  SLOT_RECT,
  STEPS,
  TIMEOUT_SUMMARY,
  W,
  evaluatePlacement,
  pieceById,
  remainingSlot,
  scoreFor,
  slotCentre,
  type Filled,
  type PieceId,
  type SlotId,
} from './logic';
import './form.css';

type Mode = 'idle' | 'drag' | 'return' | 'placed' | 'hop';
interface RT {
  id: PieceId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
  rot: number;
  rotT: number;
  tilt: number;
  s: number;
  mode: Mode;
  slot?: SlotId;
  dx: number;
  dy: number;
  downAt: Pt;
  moved: number;
  hop: { t0: number; fx: number; fy: number; x: number; y: number };
  nextHop: number;
  phi: number;
  el: SVGGElement | null;
}

const apply = (rt: RT) =>
  rt.el?.setAttribute(
    'transform',
    `translate(${rt.x.toFixed(1)} ${rt.y.toFixed(1)}) rotate(${(rt.rot + rt.tilt).toFixed(1)}) scale(${rt.s.toFixed(3)})`,
  );

const BOUNDS = { x0: 90, x1: 710, y0: 44, y1: 436 };

function slotAt(p: Pt): SlotId | null {
  for (const id of SLOT_IDS) {
    const r = SLOT_RECT[id];
    if (p.x > r.x - 50 && p.x < r.x + r.w + 50 && p.y > r.y - 18 && p.y < r.y + r.h + 18) return id;
  }
  return null;
}

export function FormOutOfControl(props: MiniGameProps) {
  const api = useMiniGame('form-out-of-control', props, TIMEOUT_SUMMARY, SKIP_SUMMARY);
  const { reduced, status } = api;

  const [step, setStep] = useState(0);
  const [wantSlot, setWantSlot] = useState<SlotId | null>('C');
  const [text, setText] = useState(STEPS[0].text);
  const [note, setNote] = useState('');
  const [filled, setFilled] = useState<Filled>({});
  const [held, setHeld] = useState<PieceId | null>(null);
  const [speak, setSpeak] = useState(0);
  const [shake, setShake] = useState(false);
  const [approved, setApproved] = useState(false);
  const [flying, setFlying] = useState(false);

  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;
  const statusRef = useRef(status);
  statusRef.current = status;
  const apiRef = useRef(api);
  apiRef.current = api;
  const elapsedRef = useRef(0);
  elapsedRef.current = api.elapsedMs;
  const stepRef = useRef(0);
  const wantRef = useRef<SlotId | null>('C');
  const filledRef = useRef<Filled>({});
  const heldRef = useRef<PieceId | null>(null);
  const amendStarted = useRef(false);
  const misses = useRef(0);
  const lockedRef = useRef(false);
  const timers = useRef<number[]>([]);
  const pointer = useRef<Pt | null>(null);
  const dragId = useRef<PieceId | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const [rts] = useState(() => {
    const r = {} as Record<PieceId, RT>;
    PIECES.forEach((p, i) => {
      r[p.id] = {
        id: p.id,
        x: p.home.x,
        y: p.home.y,
        vx: 0,
        vy: 0,
        tx: p.home.x,
        ty: p.home.y,
        rot: p.rot,
        rotT: p.rot,
        tilt: 0,
        s: 1,
        mode: 'idle',
        dx: 0,
        dy: 0,
        downAt: { x: 0, y: 0 },
        moved: 0,
        hop: { t0: 0, fx: 0, fy: 0, x: 0, y: 0 },
        nextHop: 2800 + i * 400,
        phi: i * 1.7,
        el: null,
      };
    });
    return r;
  });

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);
  useEffect(() => {
    const t = timers.current;
    return () => t.forEach((id) => window.clearTimeout(id));
  }, []);

  const say = useCallback((msg: string) => {
    setNote(msg);
    apiRef.current.announce(msg);
  }, []);

  const speakNow = useCallback((msg: string, want: SlotId | null) => {
    wantRef.current = want;
    setWantSlot(want);
    setText(msg);
    setSpeak((n) => n + 1);
    apiRef.current.announce(msg);
  }, []);

  /* ----- loop ----- */
  useEffect(() => {
    if (status !== 'playing') return;
    let raf = 0;
    const t00 = performance.now();
    let last = t00;
    const tick = (now: number) => {
      const dt = Math.min(0.04, Math.max(0, (now - last) / 1000));
      last = now;
      const t = now - t00;
      const calm = reducedRef.current;
      const ptr = pointer.current;

      for (const p of PIECES) {
        const rt = rts[p.id];
        const px = rt.x;
        if (rt.mode === 'drag') {
          if (calm) {
            rt.x = rt.tx;
            rt.y = rt.ty;
          } else if (p.trait === 'heavy') {
            // a signature with its own weight problems: lags, overshoots, apologises
            rt.vx += (95 * (rt.tx - rt.x) - 7 * rt.vx) * dt;
            rt.vy += (95 * (rt.ty - rt.y) - 7 * rt.vy) * dt;
            rt.x += rt.vx * dt;
            rt.y += rt.vy * dt;
          } else {
            const k = Math.min(1, dt * 34);
            rt.x += (rt.tx - rt.x) * k;
            rt.y += (rt.ty - rt.y) * k;
          }
          rt.s += (1.07 - rt.s) * Math.min(1, dt * 20);
        } else if (rt.mode === 'return') {
          const k = calm ? 1 : Math.min(1, dt * 9);
          rt.x += (p.home.x - rt.x) * k;
          rt.y += (p.home.y - rt.y) * k;
          rt.s += (1 - rt.s) * k;
          if (Math.hypot(p.home.x - rt.x, p.home.y - rt.y) < 0.8) {
            rt.x = p.home.x;
            rt.y = p.home.y;
            rt.mode = 'idle';
          }
        } else if (rt.mode === 'placed' && rt.slot) {
          const c = slotCentre(rt.slot);
          const k = calm ? 1 : Math.min(1, dt * 16);
          rt.x += (c.x - rt.x) * k;
          rt.y += (c.y - rt.y) * k;
          rt.s += (1 - rt.s) * k;
          rt.rotT = 0;
        } else if (rt.mode === 'hop') {
          const pr = clamp((now - rt.hop.t0) / 720, 0, 1);
          const e = 1 - Math.pow(1 - pr, 3);
          rt.x = rt.hop.fx + (rt.hop.x - rt.hop.fx) * e;
          rt.y = rt.hop.fy + (rt.hop.y - rt.hop.fy) * e - Math.sin(pr * Math.PI) * 70;
          rt.tilt = Math.sin(pr * Math.PI * 2) * 26;
          if (pr >= 1) {
            rt.mode = 'idle';
            rt.tilt = 0;
          }
        } else if (rt.mode === 'idle' && !calm) {
          if (p.trait === 'skittish' && ptr) {
            const ddx = rt.x - ptr.x;
            const ddy = rt.y - ptr.y;
            const d = Math.hypot(ddx, ddy);
            if (d < 150 && d > 0.1) {
              rt.vx += (ddx / d) * 4200 * dt;
              rt.vy += (ddy / d) * 4200 * dt;
            }
          }
          const sp = Math.hypot(rt.vx, rt.vy);
          if (sp > 560) {
            rt.vx *= 560 / sp;
            rt.vy *= 560 / sp;
          }
          const damp = Math.pow(0.1, dt);
          rt.vx *= damp;
          rt.vy *= damp;
          rt.x += rt.vx * dt;
          rt.y += rt.vy * dt;
          if (rt.x < BOUNDS.x0) (rt.x = BOUNDS.x0), (rt.vx = Math.abs(rt.vx) * 0.3);
          if (rt.x > BOUNDS.x1) (rt.x = BOUNDS.x1), (rt.vx = -Math.abs(rt.vx) * 0.3);
          if (rt.y < BOUNDS.y0) (rt.y = BOUNDS.y0), (rt.vy = Math.abs(rt.vy) * 0.3);
          if (rt.y > BOUNDS.y1) (rt.y = BOUNDS.y1), (rt.vy = -Math.abs(rt.vy) * 0.3);
          if (p.trait === 'restless' && t > rt.nextHop && stepRef.current >= 2) {
            // the carbon copy cannot stay put: it hops to a new spot every few seconds
            // never land on top of a sibling: pick the candidate furthest from the other loose pieces
            let best = { x: rt.x, y: rt.y, d: -1 };
            for (let n = 0; n < 8; n++) {
              const side = Math.random() < 0.5 ? -1 : 1;
              const cx = side < 0 ? 60 + Math.random() * 130 : 610 + Math.random() * 130;
              const cy = 90 + Math.random() * 320;
              let dmin = Infinity;
              for (const o of PIECES) {
                const ort = rts[o.id];
                if (o.id === p.id || ort.mode === 'placed') continue;
                dmin = Math.min(dmin, Math.hypot(ort.x - cx, (ort.y - cy) * 1.6));
              }
              if (dmin > best.d) best = { x: cx, y: cy, d: dmin };
            }
            rt.hop = { t0: now, fx: rt.x, fy: rt.y, x: best.x, y: best.y };
            rt.mode = 'hop';
            rt.nextHop = t + 2600 + Math.random() * 1600;
          }
        }

        const tiltTarget = rt.mode === 'drag' ? clamp((rt.x - px) / Math.max(dt, 0.001) * 0.035, -14, 14) : 0;
        if (rt.mode !== 'hop') rt.tilt += (tiltTarget - rt.tilt) * Math.min(1, dt * 12);
        const idleWob = rt.mode === 'idle' && !calm ? Math.sin(t / 380 + rt.phi) * 2.2 : 0;
        rt.rot += (rt.rotT - rt.rot) * (calm ? 1 : Math.min(1, dt * 14));
        if (Math.abs(rt.rotT - rt.rot) < 0.05) rt.rot = rt.rotT;
        const saved = rt.rot;
        rt.rot = saved + idleWob;
        apply(rt);
        rt.rot = saved;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [status, rts]);

  /* ----- story ----- */
  const beginStep = useCallback(
    (n: number, f: Filled) => {
      stepRef.current = n;
      setStep(n);
      const st = STEPS[n];
      speakNow(st.text, st.slot === '*' ? remainingSlot(f) : st.slot);
    },
    [speakNow],
  );

  const finale = useCallback(() => {
    lockedRef.current = true;
    setApproved(true);
    say('Form approved (provisionally, subject to itself).');
    later(() => setFlying(true), reducedRef.current ? 100 : 1000);
    later(
      () => apiRef.current.finish('success', FINAL_SUMMARY, scoreFor(elapsedRef.current, misses.current)),
      reducedRef.current ? 600 : 2500,
    );
  }, [later, say]);

  const reject = useCallback(
    (id: PieceId, quip: string) => {
      const rt = rts[id];
      rt.mode = 'return';
      misses.current += 1;
      say(quip);
      if (!reducedRef.current) {
        setShake(true);
        later(() => setShake(false), 380);
      }
    },
    [rts, later, say],
  );

  const attempt = useCallback(
    (id: PieceId, slot: SlotId) => {
      if (lockedRef.current || statusRef.current !== 'playing') return;
      const rt = rts[id];
      const st = STEPS[stepRef.current];
      const want = st && st.slot === '*' ? remainingSlot(filledRef.current) : wantRef.current;
      const ev = evaluatePlacement({
        step: stepRef.current,
        piece: id,
        slot,
        rot: rt.rotT,
        wantSlot: want,
        filled: filledRef.current,
      });
      if (!ev.ok) {
        reject(id, ev.quip);
        return;
      }
      const f = { ...filledRef.current, [slot]: id };
      filledRef.current = f;
      setFilled(f);
      rt.mode = 'placed';
      rt.slot = slot;
      rt.s = 1.1;
      say(st.accepted);
      const next = stepRef.current + 1;
      if (next >= STEPS.length) {
        stepRef.current = next;
        setStep(next);
        finale();
      } else later(() => beginStep(next, f), reducedRef.current ? 150 : 900);
    },
    [rts, reject, say, finale, later, beginStep],
  );

  /** The Signature's instruction is amended mid-drag. The banner at the moment of release is what counts. */
  const onPickedUp = useCallback(
    (id: PieceId) => {
      const st = STEPS[stepRef.current];
      if (!st || st.piece !== id || !st.amend || amendStarted.current) return;
      amendStarted.current = true;
      for (const a of st.amend)
        later(() => {
          const placedAlready = Object.values(filledRef.current).includes(id);
          if (stepRef.current === STEPS.indexOf(st) && !lockedRef.current && !placedAlready) speakNow(a.text, a.slot);
        }, a.afterMs);
    },
    [later, speakNow],
  );

  /* ----- pointer ----- */
  const down = (id: PieceId) => (e: PointerEvent<SVGGElement>) => {
    const rt = rts[id];
    if (statusRef.current !== 'playing' || lockedRef.current || rt.mode === 'placed' || !svgRef.current) return;
    capture(e);
    const p = toStage(svgRef.current, e, W, H);
    rt.dx = rt.x - p.x;
    rt.dy = rt.y - p.y;
    rt.tx = rt.x;
    rt.ty = rt.y;
    rt.vx = 0;
    rt.vy = 0;
    rt.downAt = p;
    rt.moved = 0;
    rt.mode = 'drag';
    dragId.current = id;
    rt.el?.setAttribute('data-dragging', 'true');
    rt.el?.parentNode?.appendChild(rt.el);
    onPickedUp(id);
    e.preventDefault();
  };

  const move = (e: PointerEvent<SVGSVGElement>) => {
    if (!svgRef.current) return;
    const p = toStage(svgRef.current, e, W, H);
    pointer.current = p;
    const id = dragId.current;
    if (!id) return;
    const rt = rts[id];
    rt.tx = p.x + rt.dx;
    rt.ty = p.y + rt.dy;
    rt.moved = Math.max(rt.moved, Math.hypot(p.x - rt.downAt.x, p.y - rt.downAt.y));
  };

  const up = () => {
    const id = dragId.current;
    if (!id) return;
    dragId.current = null;
    const rt = rts[id];
    rt.el?.removeAttribute('data-dragging');
    rt.mode = 'idle';
    rt.vx = 0;
    rt.vy = 0;
    if (rt.moved < 7) {
      // a tap turns the paper over
      rt.rotT += 180;
      say(`${pieceById(id).label} turned over.`);
      return;
    }
    const slot = slotAt({ x: rt.x, y: rt.y });
    if (!slot) {
      rt.mode = 'return';
      say('The piece has returned to its desk of origin. It was not asked.');
      return;
    }
    attempt(id, slot);
  };

  /* ----- keyboard ----- */
  const hold = (id: PieceId | null) => {
    heldRef.current = id;
    setHeld(id);
    if (id) {
      onPickedUp(id);
      say(`Holding ${pieceById(id).label}. Tab to a slot and press Enter. R turns it over. Escape puts it down.`);
    }
  };

  const onPieceKey = (id: PieceId) => (e: KeyboardEvent) => {
    if (statusRef.current !== 'playing' || lockedRef.current || rts[id].mode === 'placed') return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      hold(heldRef.current === id ? null : id);
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      rts[id].rotT += 180;
      say(`${pieceById(id).label} turned over.`);
    } else if (e.key === 'Escape') hold(null);
  };

  const onSlotKey = (slot: SlotId) => (e: KeyboardEvent) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    const id = heldRef.current;
    if (!id) {
      say('Nothing is being held. Pick up a piece first: Tab to it and press Enter.');
      return;
    }
    hold(null);
    attempt(id, slot);
  };

  const setEl = (id: PieceId) => (el: SVGGElement | null) => {
    rts[id].el = el;
    if (el) apply(rts[id]);
  };

  const done = step >= STEPS.length;
  const targetPiece = done ? null : STEPS[step].piece;
  const tag = done ? 'Closed' : `Instruction ${step + 1} of ${STEPS.length}`;
  const wantSlotShown = done ? null : wantSlot;

  return (
    <GameFrame
      api={api}
      gameId="form-out-of-control"
      formNo="Form 27-B/ii"
      title="Form Out Of Control"
      className={props.className}
      stageClass={shake ? 'cfmg-shake' : ''}
      briefing={
        <>
          <p>A routine form has become uncooperative. Its sections have left the document and are being difficult about it.</p>
          <p>Follow the department&rsquo;s instructions <em>exactly as they are currently worded</em>. The wording may change.</p>
          <p>
            <em>Tap a piece to turn it over.</em>
          </p>
        </>
      }
      controls={
        <>
          <b>Mouse / touch:</b> drag each piece into its slot; tap a piece to turn it over. <b>Keyboard:</b> Tab to a piece, Enter to pick it
          up, R to turn it over, Tab to a slot and Enter to place it. Escape puts it down.
        </>
      }
      orders={
        <div className="cfmg-orders">
          <b>{tag}</b> {text} {note && <em className="cfmg-note">— {note}</em>}
        </div>
      }
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid meet"
        role="group"
        aria-label="Form 27-B/ii with four empty slots and four loose sections"
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerLeave={() => {
          pointer.current = null;
        }}
        className="frm"
      >
        <Desk />
        <Tannoy speakKey={reduced ? 0 : speak} />

        <g className={flying ? 'frm-fly' : ''}>
          <FormPaper />

          {SLOT_IDS.map((id) => {
            const r = SLOT_RECT[id];
            const isTarget = wantSlotShown === id && !filled[id];
            return (
              <g
                key={id}
                role="button"
                tabIndex={status === 'playing' && !filled[id] ? 0 : -1}
                aria-label={`Slot ${id}${filled[id] ? `, filled by ${pieceById(filled[id]!).label}` : ', empty'}. Press Enter to place the held piece here.`}
                aria-disabled={filled[id] ? true : undefined}
                data-testid={`slot-${id}`}
                className="frm-slot"
                onKeyDown={onSlotKey(id)}
              >
                <rect x={r.x - 4} y={r.y - 4} width={r.w + 8} height={r.h + 8} fill="transparent" />
                {isTarget && <rect className="frm-hint" x={r.x - 3} y={r.y - 3} width={r.w + 6} height={r.h + 6} fill="none" aria-hidden="true" />}
                <rect data-focus-ring x={r.x - 6} y={r.y - 6} width={r.w + 12} height={r.h + 12} fill="none" stroke="#b3231b" strokeWidth="3" strokeDasharray="6 4" />
              </g>
            );
          })}

          {PIECES.map((p) => {
            const isPlaced = SLOT_IDS.some((s) => filled[s] === p.id);
            return (
            <g
              key={p.id}
              ref={setEl(p.id)}
              className="cfmg-drag frm-piece"
              role="button"
              tabIndex={status === 'playing' && !isPlaced ? 0 : -1}
              aria-pressed={held === p.id}
              aria-label={`Loose section: ${p.label}${p.rot ? ', upside down' : ''}. Press Enter to pick it up, R to turn it over.`}
              data-testid={`piece-${p.id}`}
              data-held={held === p.id ? 'true' : undefined}
              data-target={targetPiece === p.id ? 'true' : undefined}
              onPointerDown={down(p.id)}
              onKeyDown={onPieceKey(p.id)}
            >
              <rect data-focus-ring x="-92" y="-38" width="184" height="76" fill="none" stroke="#b3231b" strokeWidth="3" strokeDasharray="6 4" />
              <rect className="frm-ring" x="-90" y="-36" width="180" height="72" fill="none" aria-hidden="true" />
              <rect x="-86" y="-32" width="174" height="64" fill="transparent" />
              <PieceArt id={p.id} title={p.title} sub={p.sub} />
            </g>
            );
          })}

          {approved && (
            <g className="frm-approved" aria-hidden="true">
              <g transform={`translate(${FORM.x + FORM.w / 2} ${FORM.y + 250}) rotate(-12)`}>
                <rect x="-132" y="-44" width="264" height="88" fill="#f6efdc" fillOpacity="0.9" stroke="#b3231b" strokeWidth="6" rx="4" />
                <text y="-4" textAnchor="middle" fontSize="34" fontWeight="800" className="mono" fill="#b3231b" letterSpacing="3">
                  APPROVED
                </text>
                <text y="28" textAnchor="middle" fontSize="12" fontWeight="700" className="mono" fill="#b3231b" letterSpacing="1.4">
                  (PROVISIONALLY, SUBJECT TO ITSELF)
                </text>
              </g>
            </g>
          )}
        </g>
      </svg>
    </GameFrame>
  );
}
