import { createContext, useContext, useEffect, useRef, useState } from 'react'
import Chicken from './integration/Chicken'
import { vfx } from './integration/vfx'
import * as sfx from './audio'
import { NUDGES, SUPERVISOR, shooLine } from './story'
import type { Stage } from './story'

export const reduceMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/* Supervisor requests escalate across the whole journey. */
export const StoryCtx = createContext<{ supLevel: number; ask: () => number }>({ supLevel: 0, ask: () => 0 })

/** Clerk Pell's dialogue: types itself out; screen readers get the full line at once. */
export function Clerk({ text, who = 'Clerk Pell' }: { text: string; who?: string }) {
  const { ask } = useContext(StoryCtx)
  const [override, setOverride] = useState<string | null>(null)
  const [shown, setShown] = useState('')
  const hold = useRef(0)
  const line = override ?? text

  useEffect(() => {
    if (reduceMotion()) {
      setShown(line)
      return
    }
    let i = 0
    setShown('')
    const id = setInterval(() => {
      i += 2
      setShown(line.slice(0, i))
      if (i >= line.length) clearInterval(id)
    }, 20)
    return () => clearInterval(id)
  }, [line])

  useEffect(() => () => window.clearTimeout(hold.current), [])

  const request = () => {
    const level = ask()
    setOverride(SUPERVISOR[Math.min(level, SUPERVISOR.length) - 1])
    if (level === 4) {
      vfx('chicken-enter', { part: 'supervisor' })
      sfx.cluck()
    } else sfx.tick()
    window.clearTimeout(hold.current)
    hold.current = window.setTimeout(() => setOverride(null), 9000)
  }

  return (
    <div className="clerk-panel">
      <p className="clerk" aria-live="polite">
        <b>{who}:</b> <span aria-hidden="true">{shown}</span>
        <span className="sr">{line}</span>
      </p>
      <button className="link small" onClick={request}>
        Request a supervisor
      </button>
    </div>
  )
}

/** Re-arms whenever the user acts; after `ms` of silence, feeds the next nudge. */
export function useNudges(kind: keyof typeof NUDGES, active: boolean, say: (t: string) => void, ms = 14000) {
  const idx = useRef(0)
  useEffect(() => {
    if (!active) return
    let timer = 0
    const arm = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        const lines = NUDGES[kind]
        if (idx.current < lines.length) say(lines[idx.current++])
        arm()
      }, ms)
    }
    const events = ['pointerdown', 'keydown']
    events.forEach((e) => window.addEventListener(e, arm))
    arm()
    return () => {
      window.clearTimeout(timer)
      events.forEach((e) => window.removeEventListener(e, arm))
    }
  }, [kind, active, say, ms])
}

export function Memo({ stage }: { stage: Stage }) {
  const m = stage.memo
  return (
    <aside className="memo" aria-label={`Department memo number ${m.n}`}>
      <div className="memo-tab">
        MEMO
        <b>No. {m.n}</b>
      </div>
      <div className="memo-body">
        <p className="memo-head">
          <span className="memo-no">MEMO No. {m.n}</span>
          <span>FROM: {m.from}</span>
          <span>RE: {m.re}</span>
        </p>
        <p className="memo-text">{m.body}</p>
      </div>
    </aside>
  )
}

export function StatusBar({ stage }: { stage: Stage }) {
  return (
    <div className="status">
      <span>
        Department status: <b>{stage.status}</b>
      </span>
      <span className="integrity" aria-label={`Institutional integrity ${stage.integrity} percent`}>
        <span className="int-lab">Institutional integrity</span>
        <span className={'integrity-bar' + (stage.integrity < 45 ? ' low' : '')} aria-hidden="true">
          <i style={{ width: `${stage.integrity}%` }} />
        </span>
        <b>{stage.integrity}%</b>
      </span>
    </div>
  )
}

/** Optional extended entertainment. Pure fun: it records nothing and affects no score. */
export function ShooCorner() {
  const [n, setN] = useState(0)
  const [spot, setSpot] = useState({ x: 40, flip: false })
  const [flap, setFlap] = useState(false)
  const shoo = () => {
    sfx.cluck()
    const x = Math.round(5 + Math.random() * 78)
    setSpot((s) => ({ x, flip: x < s.x }))
    setN((v) => v + 1)
    setFlap(true)
    window.setTimeout(() => setFlap(false), 450)
  }
  return (
    <details className="shoo">
      <summary>Optional: attend to the Acting Director</summary>
      <div className="shoo-pen">
        <button
          className="shoo-chk"
          style={{ left: `${spot.x}%` }}
          onClick={shoo}
          aria-label="Shoo the Acting Director (a chicken)"
        >
          <Chicken pose={flap ? 'flap' : 'idle'} size={64} flip={spot.flip} />
        </button>
      </div>
      <p className="clerk" aria-live="polite">
        <b>Pell:</b> {n === 0 ? 'He is the Acting Director. Please do not touch him. (Everyone does.)' : shooLine(n)}
        {n > 0 && <span className="shoo-count"> · shooed {n}×</span>}
      </p>
    </details>
  )
}
