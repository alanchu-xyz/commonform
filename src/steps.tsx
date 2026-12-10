import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { REASONS, clamp } from './content'
import * as sfx from './audio'
import Chicken from './integration/Chicken'
import { GovernmentStamp } from './vfx/commonform-vfx'
import { vfx } from './integration/vfx'
import { music } from './integration/music'
import { Clerk, reduceMotion, useNudges } from './ui'
import {
  BREATH_CHICKEN,
  BREATH_FINAL_CHICKEN,
  BREATH_INTRO,
  CHICKEN_LATE,
  CHICKEN_MISSED,
  CHICKEN_ON_TARGET,
  CHICKEN_STAMPED,
  DECLARE_QUIP,
  FIRE_DRILL,
  PELL_AFTER_SIG,
  PELL_INTRO,
  REASON_QUIPS,
  STAMP_INTRO,
  VERIFY_LINES,
  chickenAuthorised,
  nameQuip,
  sigIntro,
} from './story'

export function Item({ n, label, children }: { n: number | string; label: string; children: ReactNode }) {
  return (
    <section className="item">
      <div className="lab">
        <b>{n}.</b> {label}
      </div>
      {children}
    </section>
  )
}

export function PartBand({ letter, title, note }: { letter: string; title: string; note?: string }) {
  return (
    <div className="band">
      <span>
        Part {letter} — <span className="band-title">{title}</span>
      </span>
      {note && <span className="band-note">{note}</span>}
    </div>
  )
}

/* ───────────────────────── Part A: applicant ───────────────────────── */

export interface Applicant {
  name: string
  isPublic: boolean
  reason: number
}

const LINKISH = /(https?|www\.|:\/\/|\.(com|net|org|io|ca|co|me|app|dev|xyz|ly|gg))/i
export const cleanName = (v: string) =>
  v.replace(/[^\p{L}\p{N} .'’-]/gu, '').replace(/ {2,}/g, ' ').replace(/^[^\p{L}\p{N}]+/u, '')
export const nameProblem = (n: string): string | null =>
  !n ? null : LINKISH.test(n) ? 'No links, please. The Department already has enough leaflets.' : null

export function ApplicantStep({ initial, onDone }: { initial: Applicant; onDone: (a: Applicant) => void }) {
  const [name, setName] = useState(initial.name)
  const [isPublic, setPublic] = useState(initial.isPublic)
  const [reason, setReason] = useState(initial.reason)
  const [declared, setDeclared] = useState(false)
  const [say, setSay] = useState(PELL_INTRO)
  const clean = name.trim()
  const problem = nameProblem(clean)
  const ok = clean.length > 0 && declared && !problem
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (ok) {
          sfx.tick()
          onDone({ name: clean, isPublic, reason })
        }
      }}
    >
      <div className="item clerk-item">
        <Clerk text={say} />
      </div>
      <Item n={1} label="Full legal name, or the name you answer to when addressed in a shop">
        <input
          className="typed name-input"
          value={name}
          maxLength={24}
          onChange={(e) => setName(cleanName(e.target.value))}
          onBlur={() => clean && !problem && setSay(nameQuip(clean))}
          placeholder="PRINT CLEARLY"
          autoComplete="nickname"
          aria-label="Applicant name (max 24 characters)"
          required
        />
        <p className="hint">
          Use a nickname if you like: this is a game. Letters, numbers, spaces and . ' - only, up to 24 characters.
        </p>
        {problem && (
          <p className="alert" role="alert">
            {problem}
          </p>
        )}
      </Item>

      <Item n={2} label="Primary reason for requesting permission to be human">
        <fieldset className="radios">
          <legend className="sr">Reason</legend>
          {REASONS.map((r, i) => (
            <label key={r} className={'radio' + (reason === i ? ' on' : '')}>
              <input
                type="radio"
                name="reason"
                checked={reason === i}
                onChange={() => {
                  setReason(i)
                  setSay(REASON_QUIPS[i])
                }}
              />
              <span className="box" aria-hidden="true">
                {reason === i ? '✕' : ''}
              </span>
              {r}
            </label>
          ))}
        </fieldset>
      </Item>

      <Item n={3} label="Public Register (optional, off by default)">
        <label className={'radio' + (isPublic ? ' on' : '')}>
          <input type="checkbox" checked={isPublic} onChange={(e) => setPublic(e.target.checked)} />
          <span className="box" aria-hidden="true">
            {isPublic ? '✕' : ''}
          </span>
          Show my name on the public leaderboard.
        </label>
        <p className="hint">
          Off by default. If you leave it off, your result is still counted but appears as “Anonymous Applicant”.
          Your name always appears on your own certificate and on any link you choose to share.
        </p>
      </Item>

      <Item n={4} label="Declaration">
        <label className={'radio' + (declared ? ' on' : '')}>
          <input
            type="checkbox"
            checked={declared}
            onChange={(e) => {
              setDeclared(e.target.checked)
              if (e.target.checked) setSay(DECLARE_QUIP)
            }}
          />
          <span className="box" aria-hidden="true">
            {declared ? '✕' : ''}
          </span>
          I declare, under penalty of mild embarrassment, that I am (a) a person, or (b) a very convincing one.
        </label>
        <p className="hint">† Any chicken present is not authorised to be present.</p>
      </Item>

      <div className="actions">
        <button className="btn" type="submit" disabled={!ok}>
          File Part A →
        </button>
        {!ok && <span className="hint">Name and declaration required. The Department cannot proceed on vibes.</span>}
      </div>
    </form>
  )
}

/* ───────────────────────── Part B: signature ───────────────────────── */

interface Pt {
  x: number
  y: number
}
const CH = 200
const INK = '#1f3fb0'

function analyse(strokes: Pt[][], width: number) {
  let len = 0
  let turns = 0
  let n = 0
  for (const s of strokes) {
    const pts: Pt[] = []
    for (const p of s) {
      const l = pts[pts.length - 1]
      if (!l || Math.hypot(p.x - l.x, p.y - l.y) >= 8) pts.push(p)
    }
    for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)
    for (let i = 2; i < pts.length; i++) {
      const a1 = Math.atan2(pts[i - 1].y - pts[i - 2].y, pts[i - 1].x - pts[i - 2].x)
      const a2 = Math.atan2(pts[i].y - pts[i - 1].y, pts[i].x - pts[i - 1].x)
      let d = Math.abs(a2 - a1)
      if (d > Math.PI) d = 2 * Math.PI - d
      turns += d
      n++
    }
  }
  const meanTurn = n ? turns / n : 0
  const c1 = clamp(Math.round(22 + meanTurn * 95 + Math.min(len / width, 4) * 9), 5, 99)
  return { len, meanTurn, c1 }
}

const RAMP = ' .:-=+*#%@'
function toAscii(src: HTMLCanvasElement, cols = 64): string[] {
  const ctx = src.getContext('2d')
  if (!ctx) return []
  const w = src.width
  const h = src.height
  const rows = Math.max(4, Math.round(cols * (h / w) * 0.5))
  const data = ctx.getImageData(0, 0, w, h).data
  const lines: string[] = []
  for (let r = 0; r < rows; r++) {
    let line = ''
    for (let c = 0; c < cols; c++) {
      const x0 = Math.floor((c * w) / cols)
      const x1 = Math.max(x0 + 1, Math.floor(((c + 1) * w) / cols))
      const y0 = Math.floor((r * h) / rows)
      const y1 = Math.max(y0 + 1, Math.floor(((r + 1) * h) / rows))
      let sum = 0
      let cnt = 0
      for (let y = y0; y < y1; y += 2)
        for (let x = x0; x < x1; x += 2) {
          sum += data[(y * w + x) * 4 + 3]
          cnt++
        }
      const v = Math.min(1, (sum / cnt / 255) * 3.2)
      line += RAMP[Math.round(v * (RAMP.length - 1))]
    }
    lines.push(line)
  }
  return lines
}

export interface SigResult {
  c1: number
  image: string | null
  ascii: string[]
}

export function SignatureStep({ name, reason, onDone }: { name: string; reason: number; onDone: (r: SigResult) => void }) {
  const wrap = useRef<HTMLDivElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)
  const strokes = useRef<Pt[][]>([])
  const cur = useRef<Pt[] | null>(null)
  const widthRef = useRef(0)
  const lastScratch = useRef(0)
  const [remark, setRemark] = useState(sigIntro(name, reason))
  const [pending, setPending] = useState<SigResult | null>(null)
  const doneRef = useRef(onDone)
  doneRef.current = onDone
  const [c1, setC1] = useState<number | null>(null)
  const [mode, setMode] = useState<'draw' | 'type'>('draw')
  const [text, setText] = useState('')
  const [clears, setClears] = useState(0)

  const redraw = useCallback(() => {
    const c = cv.current
    const ctx = c?.getContext('2d')
    if (!c || !ctx) return
    const dpr = window.devicePixelRatio || 1
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, c.width, c.height)
    ctx.lineWidth = 3.2
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = INK
    for (const s of strokes.current) {
      ctx.beginPath()
      s.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)))
      if (s.length === 1) ctx.lineTo(s[0].x + 0.1, s[0].y)
      ctx.stroke()
    }
  }, [])

  useEffect(() => {
    const w = wrap.current
    const c = cv.current
    if (!w || !c || mode !== 'draw') return
    const fit = () => {
      const width = Math.round(w.clientWidth)
      if (!width || width === widthRef.current) return
      const dpr = window.devicePixelRatio || 1
      if (widthRef.current) {
        const k = width / widthRef.current
        strokes.current = strokes.current.map((s) => s.map((p) => ({ x: p.x * k, y: p.y })))
      }
      widthRef.current = width
      c.width = width * dpr
      c.height = CH * dpr
      c.style.height = CH + 'px'
      redraw()
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(w)
    return () => ro.disconnect()
  }, [mode, redraw])

  const pt = (e: React.PointerEvent): Pt => {
    const r = cv.current!.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  const evaluate = () => {
    const a = analyse(strokes.current, widthRef.current)
    if (a.len < widthRef.current * 0.25) {
      setC1(null)
      setRemark('That is not a signature. That is a small dot with feelings.')
      sfx.buzz()
      return
    }
    setC1(a.c1)
    setRemark(
      a.meanTurn < 0.14
        ? 'Suspiciously straight. Only machines and tax inspectors sign like this.'
        : a.c1 < 75
          ? 'Adequately illegible. A defensible scrawl.'
          : 'Magnificent. Nobody could forge this, including you.',
    )
  }

  const down = (e: React.PointerEvent) => {
    e.preventDefault()
    cv.current!.setPointerCapture(e.pointerId)
    cur.current = [pt(e)]
    strokes.current.push(cur.current)
    setRemark('Writing… the Department is pretending not to watch.')
  }
  const move = (e: React.PointerEvent) => {
    const s = cur.current
    if (!s) return
    const p = pt(e)
    const l = s[s.length - 1]
    if (Math.hypot(p.x - l.x, p.y - l.y) < 1.2) return
    s.push(p)
    const ctx = cv.current!.getContext('2d')!
    ctx.beginPath()
    ctx.moveTo(l.x, l.y)
    ctx.lineTo(p.x, p.y)
    ctx.stroke()
    const now = performance.now()
    if (now - lastScratch.current > 70) {
      lastScratch.current = now
      sfx.scratch()
    }
  }
  const up = () => {
    if (!cur.current) return
    cur.current = null
    evaluate()
  }
  const clear = () => {
    strokes.current = []
    setC1(null)
    setClears((n) => n + 1)
    setRemark(clears >= 1 ? 'Re-signing repeatedly is a sign of doubt. Noted.' : 'Cleared. Re-signing is permitted once, as is custom.')
    redraw()
    sfx.tick()
  }

  useNudges('sig', !pending, setRemark)

  // Comedic peak 1: the verification machine compares your signature with the reference on file.
  useEffect(() => {
    if (!pending) return
    vfx('peak', { n: 1 })
    vfx('chicken-enter', { part: 'B' })
    music.stinger('peak-1')
    setRemark(VERIFY_LINES[0])
    const t = [
      window.setTimeout(() => {
        sfx.cluck()
        music.stinger('chicken')
        setRemark(VERIFY_LINES[1])
      }, 1500),
      window.setTimeout(() => setRemark(PELL_AFTER_SIG), 3300),
      window.setTimeout(() => doneRef.current(pending), 4400),
    ]
    return () => t.forEach(window.clearTimeout)
  }, [pending])

  const acceptDrawn = () => {
    const c = cv.current
    if (!c || c1 == null) return
    sfx.thunk()
    setPending({ c1, image: c.toDataURL('image/png'), ascii: toAscii(c) })
  }

  const acceptTyped = () => {
    const t = text.trim() || name
    const off = document.createElement('canvas')
    off.width = 640
    off.height = CH
    const ctx = off.getContext('2d')!
    ctx.fillStyle = INK
    ctx.font = 'italic 84px "Bodoni Moda Variable", Georgia, serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(t, 320, 100, 600)
    const distinct = new Set(t.toLowerCase()).size
    const score = clamp(Math.round(30 + distinct * 5 + Math.min(t.length, 12) * 1.5), 30, 82)
    sfx.thunk()
    setPending({ c1: score, image: off.toDataURL('image/png'), ascii: toAscii(off) })
  }

  return (
    <>
      <Item n={7} label="Signature of applicant — sign within the box">
        <p className="instr">
          Sign as you do when the card machine demands a signature it will never check. Use finger, mouse or stylus. Do
          not trace. Do not apologise.
        </p>
        {mode === 'draw' ? (
          <div className="sigbox" ref={wrap}>
            <canvas
              ref={cv}
              role="img"
              aria-label="Signature box. Draw with a pointer, or request an accommodation below to type instead."
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
              onContextMenu={(e) => e.preventDefault()}
            />
            <span className="sigx" aria-hidden="true">
              X
            </span>
            <span className="sigline" aria-hidden="true" />
            <span className="sigcap" aria-hidden="true">
              SIGN HERE — DO NOT SIGN ELSEWHERE
            </span>
          </div>
        ) : (
          <div className="typebox">
            <label className="hint" htmlFor="typedsig">
              Accommodation granted. Type the signature you would have made.
            </label>
            <input
              id="typedsig"
              className="typed"
              value={text}
              maxLength={24}
              placeholder={name}
              onChange={(e) => setText(e.target.value)}
            />
          </div>
        )}
        {pending && (
          <div className="verify" role="status">
            <span className="verify-cap" aria-hidden="true">
              VERIFYING… REFERENCE ON FILE
            </span>
            <div className="verify-lane" aria-hidden="true">
              {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                <svg key={i} className="print" viewBox="0 0 12 12" style={{ left: `${6 + i * 11}%`, top: i % 2 ? '54%' : '30%', animationDelay: `${0.35 + i * 0.27}s` }}>
                  <path d="M6 11V4M6 4L2 1.5M6 4L10 1.5M6 4V0.5" fill="none" stroke="#15171c" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
              ))}
              <Chicken pose="walk" size={58} className="verify-chk" />
            </div>
          </div>
        )}
        <Clerk text={remark} />
        {c1 != null && mode === 'draw' && !pending && (
          <div className="ref">
            <svg viewBox="0 0 120 36" width="120" height="36" aria-hidden="true">
              <path
                d="M4 26 C 14 4, 22 4, 24 20 S 38 34, 46 16 S 60 2, 66 22 S 84 30, 92 12 L 116 24"
                fill="none"
                stroke="#15171c"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            <span>
              Reference signature on file. <b>Match: 0%.</b> As expected. Nobody matches themselves.
            </span>
          </div>
        )}
      </Item>
      <div className="actions">
        {pending ? (
          <button className="btn" onClick={() => doneRef.current(pending)}>
            Move on →
          </button>
        ) : mode === 'draw' ? (
          <>
            <button className="btn" onClick={acceptDrawn} disabled={c1 == null}>
              Accept signature →
            </button>
            <button className="btn ghost" onClick={clear} disabled={!strokes.current.length && c1 == null && clears === 0}>
              Clear
            </button>
            <button className="link" onClick={() => setMode('type')}>
              Request accommodation (Form HU-1A): type instead
            </button>
          </>
        ) : (
          <>
            <button className="btn" onClick={acceptTyped}>
              Accept signature →
            </button>
            <button className="link" onClick={() => setMode('draw')}>
              Return to the signature box
            </button>
          </>
        )}
      </div>
    </>
  )
}

/* ───────────────────────── Part C: respiration ───────────────────────── */

const TARGET = 3000

function judgeBreath(d: number): string {
  const e = Math.abs(d - TARGET)
  if (d < 800) return 'Panting recorded. The Regulations specify “breath”, not “sprint”.'
  if (e < 120) return 'Textbook. Disturbingly textbook.'
  if (e < 600) return 'Acceptable human wheeze.'
  if (d > TARGET + 1500) return 'Less a breath than a sigh. Logged under “Mood”.'
  return 'Noted. The lungs have opinions.'
}

export function BreathStep({ onDone }: { onDone: (c2: number) => void }) {
  const [durs, setDurs] = useState<number[]>([])
  const [holding, setHolding] = useState(false)
  const [ms, setMs] = useState(0)
  const [sneeze, setSneeze] = useState(false)
  const [remark, setRemark] = useState(BREATH_INTRO)
  const [final, setFinal] = useState<{ c2: number; note: string } | null>(null)
  const dRef = useRef<number[]>([])
  const holdRef = useRef(false)
  const t0 = useRef(0)
  const raf = useRef(0)
  const sneezed = useRef(false)

  const loop = useCallback(() => {
    const el = performance.now() - t0.current
    setMs(el)
    if (dRef.current.length === 1 && el > 1400 && !sneezed.current) {
      sneezed.current = true
      setSneeze(true)
      sfx.buzz()
    }
    raf.current = requestAnimationFrame(loop)
  }, [])

  const begin = useCallback(() => {
    if (holdRef.current || dRef.current.length >= 3) return
    holdRef.current = true
    t0.current = performance.now()
    setHolding(true)
    setSneeze(false)
    sfx.inhale()
    raf.current = requestAnimationFrame(loop)
  }, [loop])

  const end = useCallback(() => {
    if (!holdRef.current) return
    holdRef.current = false
    cancelAnimationFrame(raf.current)
    const d = performance.now() - t0.current
    setHolding(false)
    setMs(0)
    sfx.exhale()
    dRef.current = [...dRef.current, d]
    setDurs(dRef.current)
    setRemark(judgeBreath(d))
    if (dRef.current.length === 3) {
      const errs = dRef.current.map((x) => Math.abs(x - TARGET))
      const mean = errs.reduce((a, b) => a + b, 0) / 3
      if (Math.max(...errs) < 110) {
        setFinal({ c2: 52, note: `Three breaths within a tenth of a second of Regulation 4(b). Lungs are not that good. Flagged: machine-adjacent. ${BREATH_FINAL_CHICKEN}` })
      } else {
        setFinal({ c2: clamp(Math.round(100 - mean / 32), 25, 98), note: `Mean deviation ${(mean / 1000).toFixed(2)} s. Respiration on file. ${BREATH_FINAL_CHICKEN}` })
      }
    }
  }, [])

  useEffect(() => {
    const stop = () => end()
    window.addEventListener('blur', stop)
    return () => {
      window.removeEventListener('blur', stop)
      cancelAnimationFrame(raf.current)
    }
  }, [end])

  useNudges('breath', !final, setRemark)

  // Comedic peak 2: after breath two, a chicken walks into the Respiration Office and breathes along.
  const chickenIn = durs.length >= 2
  useEffect(() => {
    if (durs.length !== 2) return
    vfx('peak', { n: 2 })
    vfx('chicken-enter', { part: 'C' })
    music.stinger('peak-2')
    const t = window.setTimeout(() => {
      sfx.cluck()
      setRemark(BREATH_CHICKEN)
    }, 1600)
    return () => window.clearTimeout(t)
  }, [durs.length])

  const scale = holding ? clamp(0.45 + 0.55 * (ms / TARGET), 0.45, 1.4) : 0.45
  const over = holding && ms > TARGET + 600

  return (
    <>
      <Item n={12} label="Demonstration of respiration">
        <p className="instr">
          <b>Hold the button for three seconds to inhale.</b> Release to exhale. Do it three times. Match the dashed
          ring, but not suspiciously well.
        </p>
        <div className={'lung' + (holding ? ' holding' : '') + (sneeze ? ' shake' : '')}>
          <div className="lung-target" aria-hidden="true" />
          <div className={'lung-fill' + (over ? ' over' : '')} style={{ transform: `scale(${scale})` }} aria-hidden="true" />
          {chickenIn && <Chicken pose={holding ? 'flap' : 'sit'} size={78} className={'lung-chicken' + (holding ? ' puff' : '')} flip />}
          <div className="lung-read" aria-hidden="true">
            {holding ? (ms / 1000).toFixed(2) : durs.length >= 3 ? 'DONE' : '0.00'}
            <small>{holding ? 'INHALING' : 'SECONDS'}</small>
          </div>
        </div>
        {!final && (
          <div className="holdwrap">
              <button
                className={'btn big hold' + (holding ? ' on' : '')}
                onPointerDown={(e) => {
                  e.preventDefault()
                  e.currentTarget.setPointerCapture(e.pointerId)
                  begin()
                }}
                onPointerUp={end}
                onPointerCancel={end}
                onContextMenu={(e) => e.preventDefault()}
                onKeyDown={(e) => {
                  if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
                    e.preventDefault()
                    begin()
                  }
                }}
                onKeyUp={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault()
                    end()
                  }
                }}
                onBlur={end}
                aria-label="Hold to inhale. Press and hold with pointer, or hold Space or Enter."
              >
                {holding ? 'Inhaling… release to exhale' : 'Hold to inhale'}
              </button>
          </div>
        )}
        <div className="alert-slot" role="status">
          {sneeze && <p className="alert">{FIRE_DRILL}</p>}
        </div>
        <ol className="tally" aria-label="Recorded breaths">
          {[0, 1, 2].map((i) => (
            <li key={i} className={durs[i] != null ? 'got' : ''}>
              <span>Breath {i + 1}</span>
              <b>{durs[i] != null ? (durs[i] / 1000).toFixed(2) + ' s' : '—'}</b>
            </li>
          ))}
        </ol>
        <Clerk text={remark} />
        {final && (
          <p className="clerk" aria-live="polite">
            <b>Report:</b> {final.note}
          </p>
        )}
      </Item>
      <div className="actions">
        {!final ? (
          <button
            className="link"
            onClick={() => {
              sfx.tick()
              setFinal({ c2: 60, note: 'Self-declared breathing accepted. Lungs not inspected.' })
            }}
          >
            Request accommodation: I breathe without instruction
          </button>
        ) : (
          <button className="btn" onClick={() => onDone(final.c2)}>
            File Part C →
          </button>
        )}
      </div>
    </>
  )
}

/* ───────────────────────── Part D: the stamp ───────────────────────── */

const S = 92 // stamp size
const BASE_DY = 26 // stamp contact face sits below the tool's centre
const TW = 150
const TH = 84

interface Imprint {
  x: number
  y: number
  rot: number
  text: string
  c3: number
  inside: boolean
}

export function StampStep({ onDone }: { onDone: (c3: number) => void }) {
  const arena = useRef<HTMLDivElement>(null)
  const stampEl = useRef<HTMLDivElement>(null)
  const targetEl = useRef<HTMLDivElement>(null)
  const sim = useRef({ x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, drag: false, ox: 0, oy: 0, t: 0, done: false, w: 600, h: 360, home: 0, sx: 0, sy: 0, moved: false })
  const [imprint, setImprint] = useState<Imprint | null>(null)
  const [remark, setRemark] = useState(STAMP_INTRO)
  const [dragging, setDragging] = useState(false)
  const [chicken, setChicken] = useState<'off' | 'target' | 'late'>('off')
  const chickenRef = useRef<'off' | 'target' | 'late'>('off')
  const setChk = (m: 'off' | 'target' | 'late') => {
    chickenRef.current = m
    setChicken(m)
  }
  useNudges('stamp', !imprint, setRemark)

  // Comedic peak 3: the chicken sits on the target box and rides it around the page.
  useEffect(() => {
    const t = window.setTimeout(() => {
      if (sim.current.done || chickenRef.current !== 'off') return
      setChk('target')
      vfx('peak', { n: 3 })
      vfx('chicken-enter', { part: 'D' })
      music.stinger('peak-3')
      sfx.cluck()
      setRemark(CHICKEN_ON_TARGET)
    }, 2600)
    return () => window.clearTimeout(t)
  }, [])

  const targetPos = (t: number) => {
    const s = sim.current
    const still = reduceMotion()
    return {
      x: s.w / 2 + (still ? 0 : Math.sin(t * 0.0011) * (s.w / 2 - TW / 2 - 14)),
      y: s.h * 0.42 + (still ? 0 : Math.sin(t * 0.0017 + 1) * (s.h * 0.14)),
    }
  }

  useEffect(() => {
    const a = arena.current
    if (!a) return
    const s = sim.current
    const measure = () => {
      s.w = a.clientWidth
      s.h = a.clientHeight
      if (!s.x && !s.y) {
        s.x = s.tx = s.w / 2
        s.y = s.ty = s.h - S / 2 - 14
        s.home = s.y
      }
      s.tx = clamp(s.tx, S / 2, s.w - S / 2)
      s.ty = clamp(s.ty, S / 2, s.h - S / 2)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(a)
    let last = performance.now()
    let id = 0
    const frame = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000)
      last = now
      if (!s.done) {
        s.t = now
        // spring toward the pointer: heavy, slightly underdamped
        const k = 95
        const c = 8.5
        s.vx += (k * (s.tx - s.x) - c * s.vx) * dt
        s.vy += (k * (s.ty - s.y) - c * s.vy) * dt
        s.x += s.vx * dt
        s.y += s.vy * dt
        const tp = targetPos(now)
        if (targetEl.current) targetEl.current.style.transform = `translate(${tp.x - TW / 2}px, ${tp.y - TH / 2}px)`
      }
      if (stampEl.current) {
        const lift = s.drag ? -10 : 0
        const tilt = clamp(s.vx * 0.02, -14, 14)
        stampEl.current.style.transform = `translate(${s.x - S / 2}px, ${s.y - S / 2 + lift}px) rotate(${tilt}deg)`
      }
      id = requestAnimationFrame(frame)
    }
    id = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(id)
      ro.disconnect()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const slam = () => {
    const s = sim.current
    if (s.done) return
    s.done = true
    s.drag = false
    setDragging(false)
    const tp = targetPos(s.t)
    const by = s.y + BASE_DY
    const dx = s.x - tp.x
    const dy = by - tp.y
    const d = Math.hypot(dx, dy)
    const dn = d / (s.w / 600)
    const inside = Math.abs(dx) < TW / 2 && Math.abs(dy) < TH / 2
    const c3 = clamp(Math.round(100 - dn * 0.5), 8, 100)
    const text = inside ? 'APPROVED' : dn < 130 ? 'APPROVED, ROUGHLY' : 'APPROVED (OF SOMETHING)'
    setImprint({ x: s.x, y: by, rot: (Math.random() - 0.5) * 12, text, c3, inside })
    const base =
      dn < 25
        ? 'Dead centre. Nobody is this good. Flagged for review, then approved.'
        : inside
          ? 'Inside the box. The Department is reluctantly impressed.'
          : dn < 130
            ? 'Close enough to be mistaken for intent.'
            : `The stamp landed ${Math.round(dn / 3.78)} mm from the box. The paper has been informed.`
    if (chickenRef.current === 'target') {
      setRemark(`${base} ${chickenAuthorised(c3) ? CHICKEN_STAMPED : CHICKEN_MISSED}`)
    } else {
      // stamped before the chicken arrived: it walks across the imprint instead
      setRemark(base)
      window.setTimeout(() => {
        setChk('late')
        vfx('peak', { n: 3 })
        vfx('chicken-enter', { part: 'D' })
        music.stinger('peak-3')
        sfx.cluck()
        setRemark(`${base} ${CHICKEN_LATE}`)
      }, 900)
    }
    // sound, vfx event and haptics fire on the stamp's visual impact (GovernmentStamp.onImpact)
  }

  const onDown = (e: React.PointerEvent) => {
    const s = sim.current
    if (s.done) return
    e.preventDefault()
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    const r = arena.current!.getBoundingClientRect()
    s.drag = true
    s.moved = false
    s.sx = e.clientX
    s.sy = e.clientY
    s.ox = e.clientX - r.left - s.x
    s.oy = e.clientY - r.top - s.y
    setDragging(true)
    sfx.tick()
  }
  const onMove = (e: React.PointerEvent) => {
    const s = sim.current
    if (!s.drag) return
    if (!s.moved && Math.hypot(e.clientX - s.sx, e.clientY - s.sy) > 8) s.moved = true
    const r = arena.current!.getBoundingClientRect()
    s.tx = clamp(e.clientX - r.left - s.ox, S / 2, s.w - S / 2)
    s.ty = clamp(e.clientY - r.top - s.oy, S / 2, s.h - S / 2)
  }
  // Only a real drag-and-release stamps. A tap, or the browser cancelling the gesture
  // (scroll takeover, call, system gesture), puts the stamp back instead.
  const onUp = () => {
    const s = sim.current
    if (!s.drag || s.done) return
    if (s.moved) slam()
    else cancelDrag('A stamp must be dragged, not merely believed in.')
  }
  const cancelDrag = (msg?: string) => {
    const s = sim.current
    if (!s.drag || s.done) return
    s.drag = false
    s.tx = s.w / 2
    s.ty = s.home || s.h - S / 2 - 14
    setDragging(false)
    if (msg) setRemark(msg)
  }
  const onKey = (e: React.KeyboardEvent) => {
    const s = sim.current
    if (s.done) return
    const step = 16
    if (e.key === 'ArrowLeft') s.tx = clamp(s.tx - step, S / 2, s.w - S / 2)
    else if (e.key === 'ArrowRight') s.tx = clamp(s.tx + step, S / 2, s.w - S / 2)
    else if (e.key === 'ArrowUp') s.ty = clamp(s.ty - step, S / 2, s.h - S / 2)
    else if (e.key === 'ArrowDown') s.ty = clamp(s.ty + step, S / 2, s.h - S / 2)
    else if (e.key === 'Enter' || e.key === ' ') slam()
    else return
    e.preventDefault()
  }

  return (
    <>
      <Item n={19} label="Application of the official stamp">
        <p className="instr">
          <b>Drag the stamp onto the dashed box and let go.</b> The box drifts; the stamp lags. One impression per
          applicant. <span className="kbd-hint">Keyboard: focus the stamp, steer with arrow keys, press Enter to stamp.</span>
        </p>
        <div className="arena" ref={arena}>
          <div className={'target' + (chicken === 'target' ? ' has-chicken' : '')} ref={targetEl} aria-hidden="true">
            <span>{chicken === 'target' ? 'CHICKEN USE ONLY' : 'OFFICIAL USE ONLY'}</span>
            <small>{chicken === 'target' ? 'STAMP HERE (REGARDLESS)' : 'STAMP HERE'}</small>
            {chicken === 'target' && <Chicken pose={imprint ? 'flap' : 'sit'} size={62} className="target-chk" />}
          </div>
          {chicken === 'late' && imprint && (
            <Chicken pose="walk" size={64} className="late-chk" style={{ top: imprint.y - 40 }} />
          )}
          {imprint && (
            <div className="imprint-wrap" style={{ left: imprint.x, top: imprint.y }}>
              <GovernmentStamp
                play
                text={imprint.text}
                tone="red"
                shape="rect"
                rotation={imprint.rot}
                size={imprint.text.length > 12 ? 230 : 150}
                joltTarget={arena}
                onImpact={() => {
                  sfx.thunk()
                  vfx('stamp-impact', { inside: imprint.inside, x: imprint.x, y: imprint.y })
                  music.stinger('stamp')
                  if (navigator.vibrate) navigator.vibrate(30)
                }}
              />
            </div>
          )}
          <div
            ref={stampEl}
            className={'stamp-tool' + (dragging ? ' drag' : '') + (imprint ? ' spent' : '')}
            role="button"
            tabIndex={imprint ? -1 : 0}
            aria-label="Rubber stamp. Use arrow keys to move it, Enter to stamp."
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={() => cancelDrag('The gesture was interrupted. The stamp has been returned to its drawer.')}
            onLostPointerCapture={() => cancelDrag()}
            onKeyDown={onKey}
            onContextMenu={(e) => e.preventDefault()}
          >
            <span className="knob" />
            <span className="neck" />
            <span className="base">
              <i>OK</i>
            </span>
          </div>
        </div>
        <Clerk text={remark} />
      </Item>
      <div className="actions">
        {imprint ? (
          <button className="btn" onClick={() => onDone(imprint.c3)}>
            Submit Application →
          </button>
        ) : (
          <button
            className="link"
            onClick={() => {
              sfx.thunk()
              onDone(50)
            }}
          >
            Request accommodation: a clerk will stamp it for me
          </button>
        )}
      </div>
    </>
  )
}
