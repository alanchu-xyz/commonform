// Adapter over the original procedural audio engine (src/vendor/commonform-audio.ts).
// Existing call sites (sfx.tick(), sfx.thunk() ...) keep working; everything is a silent no-op
// until the user turns Sound on, and enable() runs synchronously inside that click (mobile unlock).
import { commonformAudio as engine } from './vendor/commonform-audio'

export const audio = engine
;(window as unknown as { commonformAudio: typeof engine }).commonformAudio = engine // handy for QA / the integrators

export const soundOn = () => engine.enabled

/** Call directly from a click handler. Returns the new on/off state. */
export function toggleSound(): Promise<boolean> {
  const p = engine.toggle() // must start synchronously inside the gesture
  void p.then((on) => window.dispatchEvent(new CustomEvent('cf:sound', { detail: { on } })))
  return p
}
export const onSoundChange = (cb: (on: boolean) => void) => engine.onChange((s) => cb(s.enabled))

/** Optional ambient behaviour: button clicks and typewriter keys (no-ops while muted). */
export function attachAmbient() {
  const a = engine.attachButtonClicks()
  const b = engine.attachTyping()
  return () => {
    a()
    b()
  }
}

// CF-11: attachButtonClicks() already clicks on pointerdown for every button/.btn, and several onClick /
// onSubmit handlers also call tick(), giving an audible double "flam" ~100ms apart. Swallow the second one.
const BTN = 'button, [role="button"], input[type="button"], input[type="submit"], .btn'
let lastBtnDown = 0
window.addEventListener(
  'pointerdown',
  (e) => {
    const el = e.target as Element | null
    if (el && 'closest' in el && el.closest(BTN)) lastBtnDown = performance.now()
  },
  true,
)
export const tick = () => {
  if (performance.now() - lastBtnDown < 400) return
  engine.click()
}
export const scratch = () => engine.type()
export const thunk = () => engine.stamp()
export const buzz = () => engine.reject('buzzer')
export const chime = () => engine.ding()
export const cluck = () => engine.reject('squeak') // the chicken's voice is a slide-whistle boing
export const inhale = () => {} // the soundtrack carries breathing; no separate cue
export const exhale = () => {}

/** Soundtrack escalation: 0 calm -> 1 total collapse. */
export const setChaos = (v: number) => engine.setChaos(Math.min(1, Math.max(0, v)))
