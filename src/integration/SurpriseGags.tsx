import { useEffect, useRef, useState } from 'react'
import './SurpriseGags.css'

type Gag = 'chicken' | 'alert' | 'credits' | null
const KEY = 'cf-gags-seen'
const seen = (): Record<string, 1> => { try { return JSON.parse(sessionStorage.getItem(KEY) || '{}') } catch { return {} } }
const mark = (g: string) => { try { sessionStorage.setItem(KEY, JSON.stringify({ ...seen(), [g]: 1 })) } catch { /* ignore */ } }

const Chicken = ({ cls = '' }: { cls?: string }) => (
  <svg className={`sg-chicken ${cls}`} viewBox="0 0 120 110" aria-hidden="true">
    <g className="sg-legs"><path d="M50 82v20m-6 0h12M70 82v20m-6 0h12" stroke="#e8a21c" strokeWidth="4" strokeLinecap="round" fill="none" /></g>
    <ellipse cx="60" cy="62" rx="34" ry="26" fill="#fff8e7" stroke="#3b2a1a" strokeWidth="3" />
    <path d="M28 58q-16-14-6-30q8 14 14 20z" fill="#fff8e7" stroke="#3b2a1a" strokeWidth="3" />
    <circle cx="90" cy="38" r="16" fill="#fff8e7" stroke="#3b2a1a" strokeWidth="3" />
    <path d="M84 24q4-12 10-4q6-8 8 4z" fill="#d93a2b" stroke="#3b2a1a" strokeWidth="2.5" />
    <path d="M104 38l14 4-14 5z" fill="#f0a020" stroke="#3b2a1a" strokeWidth="2.5" strokeLinejoin="round" />
    <circle cx="93" cy="35" r="3" fill="#3b2a1a" /><circle cx="94" cy="34" r="1" fill="#fff" />
    <path d="M52 58q10 12 24 2" fill="none" stroke="#3b2a1a" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
)

export default function SurpriseGags() {
  const [gag, setGag] = useState<Gag>(null)
  const [phase, setPhase] = useState(0)
  const busy = useRef(false)
  const timers = useRef<number[]>([])
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)) }

  useEffect(() => {
    const play = (g: Exclude<Gag, null>, steps: number[]) => {
      if (busy.current || seen()[g]) return
      busy.current = true; mark(g); setGag(g); setPhase(0)
      steps.forEach((ms, i) => later(() => setPhase(i + 1), ms))
      later(() => { setGag(null); busy.current = false }, steps[steps.length - 1] + 400)
    }
    const onVfx = (e: Event) => {
      const { name, detail } = (e as CustomEvent).detail || {}
      if (name === 'peak' && detail?.n >= 2) later(() => play('chicken', [3200]), 600)
      if (name === 'certificate-reveal') later(() => play('credits', [900, 2600, 4200, 6200]), 2500)
    }
    const onScene = (e: Event) => {
      const s = (e as CustomEvent).detail?.scene
      if (s === 'filing') later(() => play('alert', [1400, 2800, 4200]), 1200)
    }
    window.addEventListener('cf:vfx', onVfx)
    window.addEventListener('cf:scene', onScene)
    return () => {
      window.removeEventListener('cf:vfx', onVfx); window.removeEventListener('cf:scene', onScene)
      timers.current.forEach(clearTimeout)
    }
  }, [])

  if (!gag) return null
  return (
    <div className="sg-root" aria-hidden={gag !== 'alert'}>
      {gag === 'chicken' && (
        <div className="sg-run">
          <Chicken cls="sg-run-chicken" />
          <div className="sg-memo">⚠ NOTICE 14-B: POULTRY IS NOT AUTHORIZED<span> — please stand still</span></div>
        </div>
      )}
      {gag === 'alert' && (
        <div className="sg-alert-wrap" role="status" aria-live="polite">
          <div className={`sg-alert ${phase >= 2 ? 'sg-retract' : ''}`}>
            <b>🚨 EMERGENCY</b>
            <span>{phase >= 1 ? 'The stapler has become self-aware.' : 'Attention all staff…'}</span>
          </div>
          {phase >= 2 && <div className="sg-oops">…disregard. It was just a stapler.</div>}
        </div>
      )}
      {gag === 'credits' && (
        <div className="sg-credits">
          <Chicken cls={`sg-gerald ${phase >= 2 ? 'sg-stamped' : ''}`} />
          <div className="sg-label">GERALD</div>
          {phase >= 2 && <div className="sg-stamp">CLASSIFIED<br />AS MIDDLE MANAGEMENT</div>}
          {phase >= 3 && <div className="sg-fine">Form 27-C: Poultry, Reclassified (Retroactively)</div>}
        </div>
      )}
    </div>
  )
}
