import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import type { MiniGameProps } from '../types';
import { GameFrame } from '../shared/GameFrame';
import { useMiniGame } from '../shared/useMiniGame';
import { capture, clamp, toStage, type Pt } from '../shared/svg';
import { Dial, ItemArt, Pan, ScaleBody, Sandwich } from './art';
import {
  AUTO_DECLARE_MS,
  BAND,
  BEAM_HALF,
  CHAIN,
  H,
  ITEMS,
  LIMIT,
  MAX_FAILED_DECLARATIONS,
  PAN_SCALE,
  PIVOT,
  REJECTIONS,
  SKIP_SUMMARY,
  SLOTS,
  SUCCESS_SUMMARY,
  TIMEOUT_SUMMARY,
  W,
  WAIVED_SUMMARY,
  inBand,
  itemById,
  responseFor,
  scoreFor,
  tiltFor,
  totalOf,
  type ItemId,
} from './logic';
import './baggage.css';

type Mode = 'tray' | 'pan' | 'drag';
interface RT {
  id: ItemId;
  x: number;
  y: number;
  s: number;
  rot: number;
  mode: Mode;
  dx: number;
  dy: number;
  downAt: Pt;
  moved: number;
  wasOnPan: boolean;
  el: SVGGElement | null;
}

const RAD = Math.PI / 180;

function panPos(angDeg: number, side: 1 | -1): Pt {
  const a = angDeg * RAD;
  return { x: PIVOT.x + side * BEAM_HALF * Math.cos(a), y: PIVOT.y + side * BEAM_HALF * Math.sin(a) };
}

const apply = (rt: RT) =>
  rt.el?.setAttribute(
    'transform',
    `translate(${rt.x.toFixed(1)} ${rt.y.toFixed(1)}) rotate(${rt.rot.toFixed(1)}) scale(${rt.s.toFixed(3)})`,
  );

interface Verdict {
  stamp: string;
  n: number;
  ok: boolean;
}

export function EmotionalBaggage(props: MiniGameProps) {
  const api = useMiniGame('emotional-baggage', props, TIMEOUT_SUMMARY, SKIP_SUMMARY);
  const { reduced, status } = api;

  const [placed, setPlaced] = useState<ItemId[]>([]);
  const [note, setNote] = useState('');
  const [failed, setFailed] = useState(0);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [shake, setShake] = useState(false);
  const [sandwich, setSandwich] = useState(false);

  const total = totalOf(placed);
  const resp = responseFor(total, placed.length);

  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;
  const statusRef = useRef(status);
  statusRef.current = status;
  const placedRef = useRef<ItemId[]>([]);
  placedRef.current = placed;
  const elapsedRef = useRef(0);
  elapsedRef.current = api.elapsedMs;
  const failedRef = useRef(0);
  failedRef.current = failed;
  const apiRef = useRef(api);
  apiRef.current = api;
  const lockedRef = useRef(false); // true once a verdict has ended the round
  const timers = useRef<number[]>([]);

  const [rts] = useState(() => {
    const r = {} as Record<ItemId, RT>;
    for (const it of ITEMS)
      r[it.id] = { id: it.id, x: it.home.x, y: it.home.y, s: 1, rot: 0, mode: 'tray', dx: 0, dy: 0, downAt: { x: 0, y: 0 }, moved: 0, wasOnPan: false, el: null };
    return r;
  });
  const physics = useRef({ ang: tiltFor(0), vel: 0, hot: false });
  const svgRef = useRef<SVGSVGElement>(null);
  const beamRef = useRef<SVGGElement>(null);
  const leftRef = useRef<SVGGElement>(null);
  const rightRef = useRef<SVGGElement>(null);
  const needleRef = useRef<SVGGElement>(null);
  const ringRef = useRef<SVGEllipseElement>(null);
  const dragId = useRef<ItemId | null>(null);

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);
  useEffect(() => {
    const t = timers.current;
    return () => t.forEach((id) => window.clearTimeout(id));
  }, []);

  const say = useCallback((text: string) => {
    setNote(text);
    apiRef.current.announce(text);
  }, []);

  /* ----- physics + render loop (imperative) ----- */
  useEffect(() => {
    if (status !== 'playing') return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.04, Math.max(0, (now - last) / 1000));
      last = now;
      const calm = reducedRef.current;
      const ph = physics.current;
      const target = tiltFor(totalOf(placedRef.current));
      if (calm) {
        ph.ang = target;
        ph.vel = 0;
      } else {
        // underdamped spring: overshoots and wobbles before it admits the result
        const acc = 74 * (target - ph.ang) - 5.2 * ph.vel;
        ph.vel += acc * dt;
        ph.ang += ph.vel * dt;
      }
      const L = panPos(ph.ang, -1);
      const R = panPos(ph.ang, 1);
      beamRef.current?.setAttribute('transform', `rotate(${ph.ang.toFixed(2)} ${PIVOT.x} ${PIVOT.y})`);
      leftRef.current?.setAttribute('transform', `translate(${L.x.toFixed(1)} ${L.y.toFixed(1)})`);
      rightRef.current?.setAttribute('transform', `translate(${R.x.toFixed(1)} ${R.y.toFixed(1)})`);
      needleRef.current?.setAttribute('transform', `rotate(${clamp(ph.ang * 5, -125, 125).toFixed(1)})`);

      const order = placedRef.current;
      let anyDrag = false;
      for (const it of ITEMS) {
        const rt = rts[it.id];
        let tx = rt.x;
        let ty = rt.y;
        let ts = rt.s;
        if (rt.mode === 'drag') {
          anyDrag = true;
          rt.rot *= 0.82;
        } else {
          if (rt.mode === 'pan') {
            const idx = Math.max(0, order.indexOf(it.id));
            const slot = SLOTS[idx % SLOTS.length];
            const balloon = it.id === 'hope';
            tx = R.x + slot.x;
            // dish top sits CHAIN below the hanging point; feet are ~38 below item origin
            ty = R.y + CHAIN + slot.y - 38 * PAN_SCALE - (balloon ? 34 + Math.sin(now / 420) * (calm ? 0 : 5) : 0);
            ts = PAN_SCALE;
          } else {
            tx = it.home.x;
            ty = it.home.y + (it.id === 'hope' && !calm ? Math.sin(now / 520) * 4 : 0);
            ts = 1;
          }
          const k = calm ? 1 : Math.min(1, dt * 18);
          rt.x += (tx - rt.x) * k;
          rt.y += (ty - rt.y) * k;
          rt.s += (ts - rt.s) * k;
          rt.rot *= 0.8;
          if (calm) rt.rot = 0;
        }
        apply(rt);
      }
      ph.hot = anyDrag;
      ringRef.current?.setAttribute('data-hot', anyDrag ? 'true' : 'false');
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [status, rts]);

  /* ----- actions ----- */
  const place = useCallback(
    (id: ItemId) => {
      if (statusRef.current !== 'playing' || lockedRef.current) return;
      if (placedRef.current.includes(id)) return;
      if (placedRef.current.length >= SLOTS.length) {
        rts[id].mode = 'tray';
        return;
      }
      const def = itemById(id);
      rts[id].mode = 'pan';
      const next = [...placedRef.current, id];
      placedRef.current = next;
      setPlaced(next);
      // the thud: heavier things hit harder than they should
      physics.current.vel += clamp(def.weight, -12, 14) * 2.4;
      if (def.weight >= 9 && !reducedRef.current) {
        setShake(true);
        later(() => setShake(false), 380);
      }
      say(def.placed);
    },
    [rts, later, say],
  );

  const unplace = useCallback(
    (id: ItemId) => {
      if (statusRef.current !== 'playing' || lockedRef.current) return;
      if (!placedRef.current.includes(id)) {
        rts[id].mode = 'tray';
        return;
      }
      rts[id].mode = 'tray';
      const next = placedRef.current.filter((x) => x !== id);
      placedRef.current = next;
      setPlaced(next);
      physics.current.vel -= clamp(itemById(id).weight, -12, 14) * 2.4;
      say(itemById(id).removed);
    },
    [rts, say],
  );

  const toggle = useCallback(
    (id: ItemId) => (placedRef.current.includes(id) ? unplace(id) : place(id)),
    [place, unplace],
  );

  const declare = useCallback(() => {
    if (statusRef.current !== 'playing' || lockedRef.current) return;
    const t = totalOf(placedRef.current);
    if (inBand(t)) {
      lockedRef.current = true;
      setSandwich(true);
      setVerdict({ stamp: 'PERMISSIBLE', n: Date.now(), ok: true });
      say(responseFor(t, placedRef.current.length).text);
      later(
        () =>
          apiRef.current.finish(
            'success',
            SUCCESS_SUMMARY(t),
            scoreFor(elapsedRef.current, failedRef.current),
          ),
        reducedRef.current ? 400 : 1500,
      );
      return;
    }
    const n = failedRef.current + 1;
    failedRef.current = n;
    setFailed(n);
    const rej = REJECTIONS[Math.min(n, REJECTIONS.length) - 1];
    setVerdict({ stamp: rej.stamp, n: Date.now(), ok: false });
    say(placedRef.current.length === 0 ? 'You have declared no baggage. This is itself a form of baggage. ' + rej.text : rej.text);
    if (!reducedRef.current) {
      setShake(true);
      later(() => setShake(false), 380);
    }
    if (n >= MAX_FAILED_DECLARATIONS) {
      lockedRef.current = true;
      later(() => apiRef.current.finish('waived', WAIVED_SUMMARY, 35), reducedRef.current ? 500 : 1700);
    } else {
      later(() => setVerdict((v) => (v && !v.ok ? null : v)), 1900);
    }
  }, [later, say]);

  // Hold steady in the permissible band and the department declares it for you.
  useEffect(() => {
    if (status !== 'playing' || !inBand(total) || verdict) return;
    const id = window.setTimeout(declare, AUTO_DECLARE_MS);
    return () => window.clearTimeout(id);
  }, [total, status, verdict, declare]);

  /* ----- pointer plumbing ----- */
  const down = (id: ItemId) => (e: PointerEvent<SVGGElement>) => {
    if (statusRef.current !== 'playing' || lockedRef.current || !svgRef.current) return;
    capture(e);
    const p = toStage(svgRef.current, e, W, H);
    const rt = rts[id];
    rt.dx = rt.x - p.x;
    rt.dy = rt.y - p.y;
    rt.downAt = p;
    rt.moved = 0;
    rt.wasOnPan = placedRef.current.includes(id);
    rt.mode = 'drag';
    rt.s = 1.1;
    dragId.current = id;
    rt.el?.setAttribute('data-dragging', 'true');
    // Lifting an item off the pan is felt by the scale immediately.
    if (rt.wasOnPan) {
      const next = placedRef.current.filter((x) => x !== id);
      placedRef.current = next;
      setPlaced(next);
      physics.current.vel -= clamp(itemById(id).weight, -12, 14) * 2.4;
    }
    rt.el?.parentNode?.appendChild(rt.el); // bring to front
    e.preventDefault();
  };

  const move = (e: PointerEvent<SVGSVGElement>) => {
    const id = dragId.current;
    if (!id || !svgRef.current) return;
    const p = toStage(svgRef.current, e, W, H);
    const rt = rts[id];
    const nx = p.x + rt.dx;
    const ny = p.y + rt.dy;
    rt.rot = clamp((nx - rt.x) * 0.9, -14, 14);
    rt.x = nx;
    rt.y = ny;
    rt.moved = Math.max(rt.moved, Math.hypot(p.x - rt.downAt.x, p.y - rt.downAt.y));
    apply(rt);
  };

  const up = () => {
    const id = dragId.current;
    if (!id) return;
    dragId.current = null;
    const rt = rts[id];
    rt.el?.removeAttribute('data-dragging');
    rt.mode = 'tray'; // default; place() promotes it to 'pan'
    const R = panPos(physics.current.ang, 1);
    const overPan = Math.abs(rt.x - R.x) < 128 && rt.y > R.y - 30 && rt.y < R.y + CHAIN + 70;
    const tap = rt.moved < 7;
    if (tap ? !rt.wasOnPan : overPan) place(id);
    else if (rt.wasOnPan) say(itemById(id).removed);
  };

  const keyAct = (fn: () => void) => (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fn();
    }
  };

  const setEl = (id: ItemId) => (el: SVGGElement | null) => {
    rts[id].el = el;
    if (el) apply(rts[id]);
  };

  const ang0 = physics.current.ang;
  const verdictFrame = verdict && (
    <g key={`${verdict.stamp}-${verdict.n}`} className={`bag-verdict ${verdict.ok ? 'bag-verdict-ok' : ''}`} aria-hidden="true">
      <g transform="translate(400 70) rotate(-7)">
        <rect x="-190" y="-30" width="380" height="60" rx="4" fill="#f6efdc" fillOpacity="0.92" stroke="#b3231b" strokeWidth="6" />
        <text y="12" textAnchor="middle" fontSize={verdict.stamp.length > 14 ? 30 : 38} fontWeight="800" className="mono" fill="#b3231b" letterSpacing="3">
          {verdict.stamp}
        </text>
      </g>
    </g>
  );

  return (
    <GameFrame
      api={api}
      gameId="emotional-baggage"
      formNo="Form CF-07/A"
      title="Emotional Baggage"
      className={props.className}
      stageClass={shake ? 'cfmg-shake' : ''}
      briefing={
        <>
          <p>Passengers to the Department may carry no more than <b>{LIMIT} units</b> of emotional baggage (± {BAND}). Yours is on the shelf below.</p>
          <p>Drag items onto the right-hand pan until the scale agrees with the reference weight.</p>
          <p>
            <em>The department will respond. It will not respond proportionately.</em>
          </p>
        </>
      }
      controls={
        <>
          <b>Mouse / touch:</b> drag an item onto the right pan (or tap it). Drag it off to remove it. <b>Keyboard:</b> Tab to an
          item, Enter or Space to put it on or take it off, then Tab to <i>Declare baggage</i>.
        </>
      }
      orders={
        <div className="cfmg-orders cfmg-orders-row">
          <p>
            <b>Response: {resp.label}</b> {resp.text} {note && note !== resp.text && <em className="cfmg-note">— {note}</em>}
            <span className="bag-legend">
              Weights: {ITEMS.map((it) => `${it.name.split(' (')[0]} ${it.weight < 0 ? '−' : ''}${Math.abs(it.weight)}`).join(' · ')}
            </span>
          </p>
          <button type="button" className="cfmg-btn" onClick={declare} disabled={status !== 'playing' || lockedRef.current}>
            Declare baggage
          </button>
        </div>
      }
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid meet"
        role="group"
        aria-label={`Weighing scale. Reference weight ${LIMIT} units. Your pan: ${total} units.`}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        className={`bag bag-r${resp.rank}`}
      >
        <ScaleBody />

        {/* plaques */}
        <g transform="translate(14 14)">
          <rect width="112" height="58" fill="#fffaf0" stroke="#17120e" strokeWidth="3" />
          <text x="56" y="16" textAnchor="middle" fontSize="8.5" className="mono" fill="#17120e" letterSpacing="1.5">
            PERMITTED
          </text>
          <text x="56" y="40" textAnchor="middle" fontSize="22" fontWeight="800" className="mono" fill="#17120e">
            {LIMIT}±{BAND}
          </text>
          <text x="56" y="52" textAnchor="middle" fontSize="7" className="mono" fill="#17120e" letterSpacing="2">
            UNITS
          </text>
        </g>
        <g transform="translate(672 14)" className={`bag-plaque ${resp.alarm ? 'bag-plaque-alarm' : ''}`}>
          <rect width="114" height="58" fill={resp.alarm ? '#b3231b' : '#fffaf0'} stroke="#17120e" strokeWidth="3" />
          <text x="57" y="16" textAnchor="middle" fontSize="8" className="mono" fill={resp.alarm ? '#fff' : '#b3231b'} letterSpacing="1.5">
            DEPT. RESPONSE
          </text>
          <text
            key={resp.label}
            className="bag-pop"
            x="57"
            y="41"
            textAnchor="middle"
            fontSize={resp.label.length > 8 ? 12 : 15}
            textLength={resp.label.length > 8 ? 96 : undefined}
            lengthAdjust="spacingAndGlyphs"
            fontWeight="800"
            fill={resp.alarm ? '#fff' : '#17120e'}
            letterSpacing="1"
          >
            {resp.label}
          </text>
          <g transform="translate(14 51)">
            {Array.from({ length: 7 }).map((_, i) => (
              <rect key={i} x={i * 14} y="-3" width="10" height="4" fill={i <= resp.rank ? '#b3231b' : 'rgba(23,18,14,0.2)'} stroke={resp.alarm ? '#fff' : 'none'} strokeWidth="0.6" />
            ))}
          </g>
        </g>

        {/* beam + pans (driven imperatively) */}
        <g ref={beamRef} transform={`rotate(${ang0} ${PIVOT.x} ${PIVOT.y})`}>
          <g transform={`translate(${PIVOT.x} ${PIVOT.y})`}>
            <path d="M-238 -9 H238 V9 H-238 Z" fill="#c9a24a" stroke="#17120e" strokeWidth="3.4" strokeLinejoin="round" />
            <path d="M-228 -4 H228" stroke="#fff" strokeWidth="2.6" opacity="0.35" strokeLinecap="round" />
            <circle cx="-238" cy="0" r="9" fill="#c9a24a" stroke="#17120e" strokeWidth="3.4" />
            <circle cx="238" cy="0" r="9" fill="#c9a24a" stroke="#17120e" strokeWidth="3.4" />
            <circle r="19" fill="#8c7a3d" stroke="#17120e" strokeWidth="3.4" />
            <circle r="6" fill="#17120e" />
          </g>
        </g>
        <g ref={leftRef}>
          <Pan side="ref" />
        </g>
        <g ref={rightRef}>
          <Pan side="player" />
          <ellipse ref={ringRef} data-hot="false" className="bag-ring" cx="0" cy={CHAIN + 20} rx="118" ry="62" fill="none" aria-hidden="true" />
        </g>

        {/* dial on the column */}
        <Dial total={total} />
        <g transform="translate(400 262)" aria-hidden="true">
          <g ref={needleRef}>
            <path d="M-3 6 L0 -31 L3 6 Z" fill="#b3231b" stroke="#17120e" strokeWidth="1.6" strokeLinejoin="round" />
          </g>
          <circle r="4" fill="#17120e" />
        </g>

        {/* siren lamp on top of the column */}
        <g transform="translate(400 112)" aria-hidden="true">
          <path d="M-16 0 H16 V8 H-16 Z" fill="#2a2420" stroke="#17120e" strokeWidth="3" />
          <path d="M-13 0 C-13 -22 13 -22 13 0 Z" fill={resp.alarm ? '#b3231b' : '#7a2a24'} stroke="#17120e" strokeWidth="3" className={resp.alarm ? 'bag-siren' : ''} />
          {resp.alarm && !reduced && <circle r="46" cy="-8" fill="#b3231b" opacity="0.14" className="bag-siren" />}
        </g>

        {/* the sandwich, commissioned at once */}
        {sandwich && (
          <g className="bag-sandwich" transform="translate(112 346)" aria-hidden="true">
            <Sandwich />
          </g>
        )}

        {/* items */}
        {ITEMS.map((it) => {
          const on = placed.includes(it.id);
          return (
            <g
              key={it.id}
              ref={setEl(it.id)}
              className="cfmg-drag bag-item"
              role="button"
              tabIndex={status === 'playing' ? 0 : -1}
              aria-pressed={on}
              aria-label={`${it.name}, ${it.weight} units. ${on ? 'On the scale. Press Enter to remove it.' : 'Press Enter to put it on the scale.'}`}
              data-testid={`item-${it.id}`}
              onPointerDown={down(it.id)}
              onKeyDown={keyAct(() => toggle(it.id))}
            >
              <rect data-focus-ring x="-50" y="-52" width="100" height="100" fill="none" stroke="#b3231b" strokeWidth="3" strokeDasharray="6 4" />
              <rect x="-44" y="-46" width="88" height="90" fill="transparent" />
              <ItemArt id={it.id} weight={it.weight} />
            </g>
          );
        })}

        {verdictFrame}
      </svg>
    </GameFrame>
  );
}
