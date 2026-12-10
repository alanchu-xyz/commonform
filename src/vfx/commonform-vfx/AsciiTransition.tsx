import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { hash01, usePrefersReducedMotion, useLatestRef } from './shared';

export type AsciiTransitionPhase = 'consume' | 'hold' | 'reveal';

export interface AsciiTransitionProps {
  /** Rising edge (false → true) starts a run. Once started, a run always finishes and fires its callbacks. */
  active: boolean;
  /** Viewport-pixel origin of the ring (e.g. the clicked button's centre). Defaults to screen centre. */
  origin?: { x: number; y: number } | null;
  /** Fires once, when the screen is fully dark. Swap the stage here. */
  onMidpoint?: () => void;
  /** Fires once, after the next stage is fully revealed and the overlay is gone. */
  onComplete?: () => void;
  onPhaseChange?: (phase: AsciiTransitionPhase) => void;
  consumeMs?: number;
  holdMs?: number;
  revealMs?: number;
  /** Typed out in the dark hold. */
  caption?: string;
  /** Character cell size in CSS px. Defaults to 12 (phones) / 14 / 16 (desktop). */
  cellSize?: number;
  zIndex?: number;
}

// Density ramp (light → heavy) and "administrative" glyphs that churn.
const RAMP = ' .,:-=+*#%@';
const GLYPHS = '§¶#%@&*+=/\\|01ABCDEFHKMNRSTXZ';

const PAPER: [number, number, number] = [250, 247, 239];
const INKC: [number, number, number] = [20, 18, 16];
const INK = '#141210';
const IVORY = '#F2EDE0';
const RED = '#B1221A';

const LUT_N = 48;
const LUT_BG: (string | null)[] = [];
const LUT_FA: number[] = [];
for (let j = 0; j < LUT_N; j++) {
  const k = (j + 0.5) / LUT_N;
  if (k < 0.26) LUT_BG.push(null);
  else if (k < 0.48) LUT_BG.push(`rgba(250,247,239,${((k - 0.26) / 0.22).toFixed(3)})`);
  else {
    const m0 = Math.min(1, (k - 0.48) / 0.42);
    const m = m0 * m0 * (3 - 2 * m0);
    const c = PAPER.map((p, i) => Math.round(p + (INKC[i] - p) * m));
    LUT_BG.push(`rgb(${c[0]},${c[1]},${c[2]})`);
  }
  LUT_FA.push(k < 0.26 ? 0.2 + 0.8 * (k / 0.26) : k > 0.9 ? Math.max(0, (1 - k) / 0.1) : 1);
}

const easeInOutCubic = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const easeOutCubic = (p: number) => 1 - Math.pow(1 - p, 3);

/**
 * Full-screen expanding circular ASCII transition.
 * consume: a ragged ring sweeps out from `origin`, turning the interface into type, then ink.
 * hold:    black, a typed administrative caption (onMidpoint fires here).
 * reveal:  the void opens from the same origin; characters dissolve into the next stage.
 */
export function AsciiTransition(props: AsciiTransitionProps) {
  const {
    active,
    consumeMs = 950,
    holdMs = 360,
    revealMs = 850,
    caption = 'FORM RECEIVED — PROCESSING',
    cellSize,
    zIndex = 9999,
  } = props;

  const reduced = usePrefersReducedMotion();
  const live = useLatestRef({ ...props, reduced, consumeMs, holdMs, revealMs, caption, cellSize });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [run, setRun] = useState(0);
  const [running, setRunning] = useState(false);
  const [announce, setAnnounce] = useState('');
  const prevActive = useRef(false);
  const runningRef = useRef(false);

  useEffect(() => {
    if (active && !prevActive.current && !runningRef.current) {
      runningRef.current = true;
      setRunning(true);
      setRun((r) => r + 1);
    }
    prevActive.current = active;
  }, [active]);

  useEffect(() => {
    if (!running) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const L = live.current;
    const isReduced = L.reduced;
    const tC = isReduced ? 220 : L.consumeMs;
    const tH = isReduced ? Math.max(L.holdMs, 300) : L.holdMs;
    const tR = isReduced ? 220 : L.revealMs;
    const total = tC + tH + tR;
    const salt = Math.random() * 1000;
    const ref = `REF. CF-${String(Math.floor(hash01(salt) * 900000) + 100000)}`;

    let disposed = false;
    let raf = 0;
    let midDone = false;
    let doneDone = false;
    let phase: AsciiTransitionPhase | '' = '';

    const fireMid = () => {
      if (midDone) return;
      midDone = true;
      live.current.onMidpoint?.();
    };
    const fireComplete = () => {
      if (doneDone) return;
      fireMid();
      doneDone = true;
      disposed = true;
      cancelAnimationFrame(raf);
      runningRef.current = false;
      setRunning(false);
      setAnnounce('');
      live.current.onComplete?.();
    };

    // ---- grid ---------------------------------------------------------------
    let W = 0, H = 0, OX = 0, OY = 0, cs = 14, cols = 0, n = 0, B = 120, J = 48, Rend = 0;
    let dist = new Float32Array(0);
    let jit = new Float32Array(0);
    let seed = new Float32Array(0);
    let ang = new Float32Array(0);
    let font = '';

    const build = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, W < 700 ? 1.75 : 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cs = live.current.cellSize ?? (W < 520 ? 12 : W < 1100 ? 14 : 16);
      cols = Math.ceil(W / cs);
      const rows = Math.ceil(H / cs);
      n = cols * rows;
      const o = live.current.origin;
      const ox = (OX = o ? Math.min(W, Math.max(0, o.x)) : W / 2);
      const oy = (OY = o ? Math.min(H, Math.max(0, o.y)) : H / 2);
      const maxR = Math.max(Math.hypot(ox, oy), Math.hypot(W - ox, oy), Math.hypot(ox, H - oy), Math.hypot(W - ox, H - oy));
      B = Math.min(280, Math.max(90, maxR * 0.3));
      J = B * 0.4;
      Rend = maxR + B + J + cs;
      dist = new Float32Array(n);
      jit = new Float32Array(n);
      seed = new Float32Array(n);
      ang = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const x = (i % cols) * cs + cs / 2 - ox;
        const y = Math.floor(i / cols) * cs + cs / 2 - oy;
        dist[i] = Math.hypot(x, y);
        ang[i] = Math.atan2(y, x);
        seed[i] = hash01(i * 1.371 + salt);
        jit[i] = (hash01(i * 0.917 + salt * 2.3) - 0.5) * 0.35 * B;
      }
      font = `600 ${Math.round(cs * 0.86)}px ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace`;
    };
    build();
    const onResize = () => build();
    window.addEventListener('resize', onResize);

    // ---- drawing ------------------------------------------------------------
    const drawCell = (i: number, k: number, tick: number) => {
      const x = (i % cols) * cs;
      const y = Math.floor(i / cols) * cs;
      const li = Math.min(LUT_N - 1, (k * LUT_N) | 0);
      const bg = LUT_BG[li];
      if (bg) {
        ctx.fillStyle = bg;
        ctx.fillRect(x, y, cs + 0.6, cs + 0.6);
      }
      const s = seed[i];
      const density = Math.sin(Math.PI * Math.min(1, k * 1.1));
      const ch =
        s < 0.3
          ? GLYPHS[((s * 997 + tick) | 0) % GLYPHS.length]
          : RAMP[Math.min(RAMP.length - 1, (density * (RAMP.length - 1) + s * 1.4) | 0)];
      if (ch === ' ') return;
      ctx.globalAlpha = LUT_FA[li];
      ctx.fillStyle = k < 0.08 || (s > 0.94 && k < 0.85) ? RED : k < 0.7 ? INK : IVORY;
      ctx.fillText(ch, x + cs / 2, y + cs / 2 + 1);
      ctx.globalAlpha = 1;
    };

    const drawRing = (R: number, t: number, voidInside: boolean) => {
      ctx.clearRect(0, 0, W, H);
      const tick = Math.floor(t / 85);
      const diag = cs * 0.75;
      ctx.fillStyle = INK;
      if (voidInside) {
        const Rv = R - B - J;
        if (Rv > 0) {
          ctx.beginPath();
          ctx.arc(OX, OY, Rv, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.fillRect(0, 0, W, H);
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath();
        ctx.arc(OX, OY, R + J, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.font = font;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const lo = R - B - J - cs;
      const hi = R + J + cs;
      const w1 = t * 0.003;
      const w2 = t * 0.0021;
      for (let i = 0; i < n; i++) {
        const d = dist[i];
        if (d < lo || d > hi) continue; // fast reject: well inside / outside the band
        const a = ang[i];
        const de = d + jit[i] + Math.sin(a * 7 + w1 + seed[i] * 0.6) * 0.12 * B + Math.sin(a * 3 - w2) * 0.08 * B;
        const k = voidInside ? (R - de) / B : (de - (R - B)) / B;
        if (k <= 0) continue;
        if (k >= 1) {
          const edge = voidInside ? d + diag > R - B - J : d - diag < R + J;
          if (edge) {
            ctx.fillStyle = INK;
            ctx.fillRect((i % cols) * cs, Math.floor(i / cols) * cs, cs + 0.6, cs + 0.6);
          }
          continue;
        }
        drawCell(i, k, tick);
      }
    };

    const drawHold = (p: number) => {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = INK;
      ctx.fillRect(0, 0, W, H);
      const cap = live.current.caption;
      const shown = cap.slice(0, Math.ceil(Math.min(1, p * 1.7) * cap.length));
      const fs = W < 520 ? 11 : 13;
      ctx.font = `600 ${fs}px ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace`;
      const c2 = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
      if ('letterSpacing' in c2) c2.letterSpacing = '0.18em';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const full = ctx.measureText(cap).width;
      const x0 = W / 2 - full / 2;
      const y0 = H / 2;
      ctx.fillStyle = RED;
      ctx.fillRect(x0 - fs * 1.6, y0 - fs * 0.42, fs * 0.84, fs * 0.84);
      ctx.fillStyle = IVORY;
      ctx.fillText(shown, x0, y0);
      ctx.fillStyle = 'rgba(242,237,224,0.18)';
      ctx.fillRect(x0, y0 + fs * 1.4, full, 1);
      ctx.fillStyle = RED;
      ctx.fillRect(x0, y0 + fs * 1.4, full * easeOutCubic(p), 1);
      ctx.font = `500 ${fs - 2}px ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace`;
      ctx.fillStyle = 'rgba(242,237,224,0.42)';
      ctx.fillText(ref, x0, y0 + fs * 2.8);
      if ('letterSpacing' in c2) c2.letterSpacing = '0px';
    };

    const drawFade = (alpha: number) => {
      ctx.clearRect(0, 0, W, H);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = INK;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    };

    const setPhase = (p: AsciiTransitionPhase) => {
      if (phase === p) return;
      phase = p;
      if (p === 'hold') {
        fireMid();
        setAnnounce(live.current.caption);
      }
      live.current.onPhaseChange?.(p);
    };

    const start = performance.now();
    const frame = (now: number) => {
      if (disposed) return;
      const t = now - start;
      if (t >= total) {
        ctx.clearRect(0, 0, W, H);
        fireComplete();
        return;
      }
      if (t < tC) {
        setPhase('consume');
        const p = t / tC;
        if (isReduced) drawFade(p);
        else drawRing(easeInOutCubic(p) * Rend, t, true);
      } else if (t < tC + tH) {
        setPhase('hold');
        drawHold((t - tC) / tH);
      } else {
        setPhase('reveal');
        const p = (t - tC - tH) / tR;
        if (isReduced) drawFade(1 - p);
        else drawRing(easeOutCubic(p) * Rend, t, false);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    // Safety net: rAF is paused in background tabs; timers still fire, so callbacks are guaranteed.
    const midFallback = window.setTimeout(fireMid, tC + 400);
    const fallback = window.setTimeout(fireComplete, total + 800);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(midFallback);
      window.clearTimeout(fallback);
      window.removeEventListener('resize', onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, run]);

  if (!running || typeof document === 'undefined') return null;
  return createPortal(
    <div className="cf-ascii" style={{ zIndex }} data-reduced={reduced || undefined}>
      <canvas ref={canvasRef} className="cf-ascii__canvas" aria-hidden="true" />
      <span className="cf-sr-only" role="status" aria-live="polite">
        {announce}
      </span>
    </div>,
    document.body,
  );
}

export default AsciiTransition;
