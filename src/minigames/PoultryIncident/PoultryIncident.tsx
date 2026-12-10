import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import type { MiniGameProps } from '../types';
import { GameFrame } from '../shared/GameFrame';
import { useMiniGame } from '../shared/useMiniGame';
import { capture, clamp, toStage, type Pt } from '../shared/svg';
import { GrainMemoArt, Hen, Office, SheetArt, StampArt, type HenPose } from './art';
import {
  AIR,
  BAIT_HOME,
  CERT,
  FINAL_SUMMARY,
  H,
  HEN_AT_LURE,
  LURE,
  NEST,
  ORDERS,
  SHEETS,
  SKIP_SUMMARY,
  STAMP_HOME,
  TIMEOUT_SUMMARY,
  TRAY,
  TRAY_CENTRE,
  W,
  inCertZone,
  inLureZone,
  inTrayZone,
  quip,
  scoreFor,
  type Phase,
} from './logic';
import './poultry.css';

/* ---------------- runtime (imperative, 60fps, outside React state) ---------------- */

type Mode = 'float' | 'drag' | 'fly' | 'return' | 'idle' | 'gone';
interface RT {
  key: string;
  x: number;
  y: number;
  rot: number;
  scale: number;
  vx: number;
  vy: number;
  mode: Mode;
  home: Pt;
  phi: number;
  w: number;
  // fly
  t0: number;
  fx: number;
  fy: number;
  tx: number;
  ty: number;
  dur: number;
  endScale: number;
  done?: () => void;
  // drag
  dx: number;
  dy: number;
  el: SVGGElement | null;
}

const mk = (key: string, home: Pt, over: Partial<RT> = {}): RT => ({
  key,
  x: home.x,
  y: home.y,
  rot: 0,
  scale: 1,
  vx: 0,
  vy: 0,
  mode: 'idle',
  home,
  phi: 0,
  w: 2,
  t0: 0,
  fx: 0,
  fy: 0,
  tx: 0,
  ty: 0,
  dur: 0,
  endScale: 1,
  dx: 0,
  dy: 0,
  el: null,
  ...over,
});

function makeRuntime(): Record<string, RT> {
  const r: Record<string, RT> = {};
  for (const s of SHEETS)
    r[`sheet-${s.id}`] = mk(`sheet-${s.id}`, s.start, { mode: 'float', vx: s.v.x, vy: s.v.y, phi: s.phi, w: s.w });
  r.bait = mk('bait', BAIT_HOME);
  r.stamp = mk('stamp', STAMP_HOME);
  return r;
}

const apply = (rt: RT) =>
  rt.el?.setAttribute(
    'transform',
    `translate(${rt.x.toFixed(1)} ${rt.y.toFixed(1)}) rotate(${rt.rot.toFixed(1)}) scale(${rt.scale.toFixed(3)})`,
  );

const easeOut = (p: number) => 1 - Math.pow(1 - p, 3);

/* ---------------- component ---------------- */

interface HenState {
  pose: HenPose;
  x: number;
  y: number;
  flip: boolean;
}

export function EmergencyPoultryIncident(props: MiniGameProps) {
  const api = useMiniGame('poultry-incident', props, TIMEOUT_SUMMARY, SKIP_SUMMARY);
  const { reduced, status } = api;

  const [phase, setPhase] = useState<Phase>('paper');
  const [filed, setFiled] = useState<number[]>([]);
  const [hen, setHen] = useState<HenState>({ pose: 'sit', x: NEST.x, y: NEST.y, flip: false });
  const [bubble, setBubble] = useState<{ text: string; n: number } | null>(null);
  const [stamped, setStamped] = useState(false);
  const [shake, setShake] = useState(false);
  const [note, setNote] = useState('');
  const [puff, setPuff] = useState(0);

  const phaseRef = useRef<Phase>('paper');
  phaseRef.current = phase;
  const statusRef = useRef(status);
  statusRef.current = status;
  const elapsedRef = useRef(0);
  elapsedRef.current = api.elapsedMs;
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;
  const apiRef = useRef(api);
  apiRef.current = api;

  const [rts] = useState(makeRuntime);
  const svgRef = useRef<SVGSVGElement>(null);
  const trayRef = useRef<SVGGElement>(null);
  const pointer = useRef<Pt | null>(null);
  const drag = useRef<string | null>(null);
  const stats = useRef({ squawks: 0, misses: 0 });
  const timers = useRef<number[]>([]);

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

  /* ----- animation loop ----- */
  useEffect(() => {
    if (status !== 'playing') return;
    let raf = 0;
    const t00 = performance.now();
    let last = t00;
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const t = (now - t00) / 1000;
      const calm = reducedRef.current;
      const ptr = pointer.current;
      let hot = false;

      for (const rt of Object.values(rts)) {
        if (rt.mode === 'gone') continue;

        if (rt.mode === 'fly') {
          const p = rt.dur <= 0 ? 1 : clamp((now - rt.t0) / rt.dur, 0, 1);
          const e = easeOut(p);
          rt.x = rt.fx + (rt.tx - rt.fx) * e;
          rt.y = rt.fy + (rt.ty - rt.fy) * e - Math.sin(p * Math.PI) * (calm ? 0 : 26);
          rt.scale = 1 + (rt.endScale - 1) * e;
          rt.rot *= 0.8;
          if (p >= 1) {
            rt.mode = rt.key.startsWith('sheet') ? 'gone' : 'idle';
            if (rt.mode === 'gone' && rt.el) rt.el.style.display = 'none';
            const d = rt.done;
            rt.done = undefined;
            d?.();
          }
        } else if (rt.mode === 'return') {
          const k = calm ? 1 : Math.min(1, dt * 11);
          rt.x += (rt.home.x - rt.x) * k;
          rt.y += (rt.home.y - rt.y) * k;
          rt.rot *= 0.8;
          rt.scale += (1 - rt.scale) * k;
          if (Math.hypot(rt.home.x - rt.x, rt.home.y - rt.y) < 0.6) {
            rt.x = rt.home.x;
            rt.y = rt.home.y;
            rt.rot = 0;
            rt.scale = 1;
            rt.mode = 'idle';
          }
        } else if (rt.mode === 'drag') {
          rt.rot *= 0.85;
          if (rt.key.startsWith('sheet') && inTrayZone(rt)) hot = true;
        } else if (rt.mode === 'float' && !calm) {
          // Paperwork that does not want to be filed.
          if (ptr && !drag.current) {
            const ddx = rt.x - ptr.x;
            const ddy = rt.y - ptr.y;
            const d = Math.hypot(ddx, ddy);
            if (d < 90 && d > 0.1) {
              rt.vx += (ddx / d) * 380 * dt;
              rt.vy += (ddy / d) * 380 * dt;
            }
          }
          // soft walls
          if (rt.x < AIR.x0) rt.vx += 260 * dt;
          if (rt.x > AIR.x1) rt.vx -= 260 * dt;
          if (rt.y < AIR.y0) rt.vy += 260 * dt;
          if (rt.y > AIR.y1) rt.vy -= 260 * dt;
          const sp = Math.hypot(rt.vx, rt.vy) || 1;
          const target = clamp(sp, 34, 78);
          const k = 1 + (target / sp - 1) * Math.min(1, dt * 1.6);
          rt.vx *= k;
          rt.vy *= k;
          rt.x += rt.vx * dt;
          rt.y += rt.vy * dt + Math.cos(t * rt.w + rt.phi) * 14 * dt;
          rt.rot = Math.sin(t * rt.w + rt.phi) * 13 + clamp(rt.vx * 0.12, -6, 6);
          rt.scale = 1 + Math.sin(t * rt.w * 1.7 + rt.phi) * 0.025;
        }
        apply(rt);
      }
      trayRef.current?.setAttribute('data-hot', hot ? 'true' : 'false');
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [status, rts]);

  /* ----- story beats ----- */
  const flyTo = useCallback(
    (key: string, to: Pt, dur: number, endScale: number, done?: () => void) => {
      const rt = rts[key];
      rt.mode = 'fly';
      rt.t0 = performance.now();
      rt.fx = rt.x;
      rt.fy = rt.y;
      rt.tx = to.x;
      rt.ty = to.y;
      rt.dur = reducedRef.current ? 0 : dur;
      rt.endScale = endScale;
      rt.done = done;
      rt.el?.removeAttribute('data-dragging');
    },
    [rts],
  );

  const showBubble = useCallback(
    (text: string) => {
      setBubble((b) => ({ text, n: (b?.n ?? 0) + 1 }));
      later(() => setBubble(null), 1900);
    },
    [later],
  );

  const onFiled = useCallback(
    (id: number) => {
      setFiled((f) => (f.includes(id) ? f : [...f, id]));
      say(SHEETS[id].filedLine);
    },
    [say],
  );

  const fileSheet = useCallback(
    (id: number) => {
      const rt = rts[`sheet-${id}`];
      if (!rt || rt.mode === 'fly' || rt.mode === 'gone') return;
      flyTo(rt.key, TRAY_CENTRE, 480, 0.55, () => onFiled(id));
      if (reducedRef.current) {
        // no animation frame needed in calm mode
        rt.mode = 'gone';
        if (rt.el) rt.el.style.display = 'none';
        rt.done = undefined;
        onFiled(id);
      }
    },
    [rts, flyTo, onFiled],
  );

  useEffect(() => {
    if (phase === 'paper' && filed.length === SHEETS.length) {
      later(
        () => {
          setPhase('hunt');
          say(ORDERS.hunt.text);
        },
        reducedRef.current ? 120 : 900,
      );
    }
  }, [filed.length, phase, later, say]);

  const startLure = useCallback(() => {
    setPhase('lure');
    say('The Hen has noticed lunch.');
    const k = reducedRef.current ? 0.2 : 1;
    setHen((h) => ({ ...h, pose: 'alert' }));
    later(() => setHen((h) => ({ ...h, pose: 'walk', x: HEN_AT_LURE.x, y: HEN_AT_LURE.y })), 520 * k);
    later(() => {
      setHen((h) => ({ ...h, pose: 'peck' }));
      showBubble('LUNCH.');
    }, 2100 * k);
    later(() => {
      setPhase('ratify');
      say(ORDERS.ratify.text);
    }, 3200 * k);
  }, [later, say, showBubble]);

  const dropBait = useCallback(() => {
    if (phaseRef.current !== 'hunt') return;
    phaseRef.current = 'lure';
    setPhase('lure');
    flyTo('bait', LURE, 320, 0.9, startLure);
    if (reducedRef.current) {
      rts.bait.mode = 'idle';
      rts.bait.x = LURE.x;
      rts.bait.y = LURE.y;
      apply(rts.bait);
      rts.bait.done = undefined;
      startLure();
    }
  }, [flyTo, rts, startLure]);

  const applyStamp = useCallback(() => {
    if (phaseRef.current !== 'ratify') return;
    phaseRef.current = 'stamping';
    setPhase('stamping');
    const target = { x: CERT.x + 88, y: CERT.y + 106 };
    const land = () => {
      setStamped(true);
      setShake(true);
      setHen((h) => ({ ...h, pose: 'salute', flip: true }));
      showBubble('PROMOTED.');
      say('The stamp says PROMOTED. It has only ever said PROMOTED.');
      later(() => setShake(false), 420);
      later(
        () => {
          setPhase('done');
          apiRef.current.finish(
            'success',
            FINAL_SUMMARY,
            scoreFor(elapsedRef.current, stats.current.squawks, stats.current.misses),
          );
        },
        reducedRef.current ? 400 : 1300,
      );
    };
    flyTo('stamp', target, 300, 1, land);
    if (reducedRef.current) {
      rts.stamp.mode = 'idle';
      rts.stamp.x = target.x;
      rts.stamp.y = target.y;
      apply(rts.stamp);
      rts.stamp.done = undefined;
      land();
    }
  }, [flyTo, later, rts, say, showBubble]);

  const squawk = useCallback(() => {
    if (statusRef.current !== 'playing') return;
    stats.current.squawks += 1;
    const n = stats.current.squawks;
    showBubble(quip(phaseRef.current, n));
    setPuff((p) => p + 1);
    if (phaseRef.current === 'hunt' && n % 2 === 1) say('The Hen cannot be moved by policy. She may be moved by lunch.');
    if (phaseRef.current === 'paper' && n % 2 === 1) say('The Hen is in a meeting. It has been in a meeting since 2019.');
  }, [say, showBubble]);

  /* ----- pointer plumbing ----- */
  const interactive = (key: string): boolean => {
    if (statusRef.current !== 'playing') return false;
    const ph = phaseRef.current;
    if (key.startsWith('sheet')) return ph === 'paper' && rts[key].mode !== 'fly' && rts[key].mode !== 'gone';
    if (key === 'bait') return ph === 'hunt' && rts.bait.mode !== 'fly';
    if (key === 'stamp') return ph === 'ratify' && rts.stamp.mode !== 'fly';
    return false;
  };

  const down = (key: string) => (e: PointerEvent<SVGGElement>) => {
    if (!interactive(key) || !svgRef.current) return;
    capture(e);
    const p = toStage(svgRef.current, e, W, H);
    const rt = rts[key];
    rt.mode = 'drag';
    rt.dx = rt.x - p.x;
    rt.dy = rt.y - p.y;
    rt.scale = 1.08;
    drag.current = key;
    rt.el?.setAttribute('data-dragging', 'true');
    if (rt.el && rt.el.parentNode) rt.el.parentNode.appendChild(rt.el); // bring to front
    e.preventDefault();
  };

  const move = (e: PointerEvent<SVGSVGElement>) => {
    if (!svgRef.current) return;
    const p = toStage(svgRef.current, e, W, H);
    pointer.current = p;
    const key = drag.current;
    if (!key) return;
    const rt = rts[key];
    const nx = p.x + rt.dx;
    const ny = p.y + rt.dy;
    rt.vx = clamp((nx - rt.x) * 40, -160, 160);
    rt.vy = clamp((ny - rt.y) * 40, -160, 160);
    rt.rot = clamp(rt.vx * 0.09, -16, 16);
    rt.x = nx;
    rt.y = ny;
    apply(rt);
  };

  const up = () => {
    const key = drag.current;
    if (!key) return;
    drag.current = null;
    const rt = rts[key];
    rt.el?.removeAttribute('data-dragging');
    rt.scale = 1;
    if (key.startsWith('sheet')) {
      if (inTrayZone(rt)) fileSheet(Number(key.split('-')[1]));
      else {
        rt.mode = 'float';
        if (Math.hypot(rt.vx, rt.vy) < 20) rt.vy = -40;
      }
    } else if (key === 'bait') {
      if (inLureZone(rt)) dropBait();
      else {
        rt.mode = 'return';
        stats.current.misses += 1;
        say('The memo has returned to its desk. It was not asked.');
      }
    } else if (key === 'stamp') {
      if (inCertZone(rt)) applyStamp();
      else {
        rt.mode = 'return';
        stats.current.misses += 1;
        say('The stamp must be applied to paper. The department has checked.');
      }
    }
  };

  const keyAct = (fn: () => void) => (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fn();
    }
  };

  const setEl = (key: string) => (el: SVGGElement | null) => {
    rts[key].el = el;
    if (el) {
      apply(rts[key]);
      if (rts[key].mode === 'gone') el.style.display = 'none';
    }
  };

  const o = ORDERS[phase];
  const baitVisible = phase === 'paper' || phase === 'hunt' || phase === 'lure';
  const stampVisible = (phase === 'ratify' || phase === 'stamping') && !stamped;
  const henPromoted = stamped || phase === 'done';

  return (
    <GameFrame
      api={api}
      gameId="poultry-incident"
      formNo="Form CF-07/C"
      title="Emergency Poultry Incident"
      className={props.className}
      stageClass={shake ? 'cfmg-shake' : ''}
      briefing={
        <>
          <p>A clerical error has promoted a chicken to Deputy Director. The paperwork has escaped. The Official Stamp is missing.</p>
          <p>
            <b>1.</b> Return the paperwork to the IN tray. <b>2.</b> Find the stamp. <b>3.</b> Stamp the Notice of Correction.
          </p>
          <p>
            <em>The Hen is not part of the chain of command. (She is.)</em>
          </p>
        </>
      }
      controls={
        <>
          <b>Mouse / touch:</b> drag papers to the IN tray, the memo to the ring, the stamp to the notice.{' '}
          <b>Keyboard:</b> Tab to an item, press Enter or Space to use it.
        </>
      }
      orders={
        <div className="cfmg-orders">
          <b>{o.tag}</b> {o.text} {note && <em className="cfmg-note">— {note}</em>}
        </div>
      }
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid meet"
        role="group"
        aria-label="Office scene"
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerLeave={() => {
          pointer.current = null;
        }}
        className={`poultry poultry-${phase}`}
      >
        <Office stamped={stamped} />

        <g ref={trayRef} data-hot="false" className="poultry-trayglow" aria-hidden="true">
          <rect x={TRAY.x - 6} y={TRAY.y - 6} width={TRAY.w + 12} height={TRAY.h + 12} rx="6" />
        </g>
        <text x={TRAY.x + TRAY.w / 2} y={TRAY.y - 12} textAnchor="middle" fontSize="12" fontWeight="700" className="mono" fill="#b3231b" letterSpacing="2">
          {filed.length}/{SHEETS.length} FILED
        </text>

        {phase === 'ratify' && <rect className="poultry-hint" x={CERT.x - 6} y={CERT.y - 6} width={CERT.w + 12} height={CERT.h + 12} fill="none" aria-hidden="true" />}
        {phase === 'hunt' && <ellipse className="poultry-hint" cx={LURE.x} cy={LURE.y} rx="62" ry="22" fill="none" aria-hidden="true" />}

        {/* the stamp is hidden by the Hen until she leaves */}
        <g
          ref={setEl('stamp')}
          className="cfmg-drag poultry-stamp"
          role="button"
          tabIndex={phase === 'ratify' ? 0 : -1}
          aria-hidden={stampVisible ? undefined : true}
          aria-label="The Official Stamp. Press Enter to apply it to the Notice of Correction."
          data-testid="stamp"
          visibility={stampVisible ? 'visible' : 'hidden'}
          onPointerDown={down('stamp')}
          onKeyDown={keyAct(applyStamp)}
        >
          <rect data-focus-ring x="-40" y="-56" width="80" height="96" fill="none" stroke="#b3231b" strokeWidth="3" strokeDasharray="6 4" />
          <rect x="-36" y="-52" width="72" height="88" fill="transparent" />
          <StampArt />
        </g>

        {/* the Hen */}
        <g className="hen-pos" style={{ transform: `translate(${hen.x}px, ${hen.y}px)` }}>
          <g
            className="hen-hit cfmg-drag"
            role="button"
            tabIndex={status === 'playing' ? 0 : -1}
            aria-label="The Hen (Deputy Director, Acting). Press Enter to address her."
            data-testid="hen"
            onClick={squawk}
            onKeyDown={keyAct(squawk)}
          >
            <rect data-focus-ring x="-104" y="-148" width="206" height="156" fill="none" stroke="#b3231b" strokeWidth="3" strokeDasharray="6 4" />
            <rect x="-96" y="-142" width="190" height="146" fill="transparent" />
            <g className={hen.flip ? 'hen-flip' : ''}>
              <Hen pose={hen.pose} promoted={henPromoted} />
            </g>
          </g>
          {bubble && (
            <g key={`bubble-${bubble.n}`} className="poultry-bubble" transform="translate(-34 -162)" aria-hidden="true">
              <path
                d={`M0 0 h${Math.max(70, bubble.text.length * 10 + 24)} v28 h-${Math.max(70, bubble.text.length * 10 + 24) - 22} l-12 12 l2 -12 h-12 Z`}
                fill="#fffaf0"
                stroke="#17120e"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              <text x={Math.max(70, bubble.text.length * 10 + 24) / 2} y="19" textAnchor="middle" fontSize="14" fontWeight="800" className="mono" fill="#17120e">
                {bubble.text}
              </text>
            </g>
          )}
          {!reduced && puff > 0 && (
            <g key={`puff-${puff}`} className="poultry-puff" aria-hidden="true">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <path
                  key={i}
                  d="M0 0 c6 -3 12 -1 14 5 c-6 3 -12 2 -14 -5 Z"
                  fill="#fffaf0"
                  stroke="#17120e"
                  strokeWidth="1.6"
                  style={{ ['--a' as string]: `${i * 60 - 150}deg`, ['--d' as string]: `${50 + (i % 3) * 18}px` }}
                />
              ))}
            </g>
          )}
        </g>

        {/* the grain memo */}
        <g
          ref={setEl('bait')}
          className="cfmg-drag poultry-bait"
          role="button"
          tabIndex={phase === 'hunt' ? 0 : -1}
          aria-hidden={baitVisible ? undefined : true}
          aria-label="Grain memo. Press Enter to place it on the lure ring."
          data-testid="bait"
          visibility={baitVisible ? 'visible' : 'hidden'}
          onPointerDown={down('bait')}
          onKeyDown={keyAct(dropBait)}
        >
          <rect data-focus-ring x="-44" y="-32" width="88" height="62" fill="none" stroke="#b3231b" strokeWidth="3" strokeDasharray="6 4" />
          <rect x="-40" y="-28" width="80" height="54" fill="transparent" />
          <GrainMemoArt />
        </g>

        {/* escaped paperwork — always on top */}
        {SHEETS.map((s) => (
          <g
            key={s.id}
            ref={setEl(`sheet-${s.id}`)}
            className="cfmg-drag poultry-sheet"
            role="button"
            tabIndex={phase === 'paper' && !filed.includes(s.id) ? 0 : -1}
            aria-hidden={filed.includes(s.id) ? true : undefined}
            aria-label={`Escaped paperwork: ${s.label}. Press Enter to file it in the IN tray.`}
            data-testid={`sheet-${s.id}`}
            onPointerDown={down(`sheet-${s.id}`)}
            onKeyDown={keyAct(() => phaseRef.current === 'paper' && fileSheet(s.id))}
          >
            <rect data-focus-ring x="-48" y="-60" width="98" height="122" fill="none" stroke="#b3231b" strokeWidth="3" strokeDasharray="6 4" />
            <rect x="-44" y="-56" width="92" height="116" fill="transparent" />
            <SheetArt line1={s.line1} line2={s.line2} />
          </g>
        ))}

        {phase === 'done' && !reduced && (
          <g aria-hidden="true">
            {Array.from({ length: 16 }).map((_, i) => (
              <rect
                key={i}
                className="poultry-confetti"
                x={30 + i * 45}
                y="-20"
                width="9"
                height="13"
                fill={i % 3 === 0 ? '#b3231b' : i % 3 === 1 ? '#17120e' : '#fffaf0'}
                stroke="#17120e"
                strokeWidth="1"
                style={{ ['--delay' as string]: `${(i % 6) * 90}ms`, ['--sway' as string]: `${(i % 2 ? 1 : -1) * (14 + (i % 4) * 8)}px` }}
              />
            ))}
          </g>
        )}
      </svg>
    </GameFrame>
  );
}
