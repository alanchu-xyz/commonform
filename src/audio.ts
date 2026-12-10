// Optional, off by default. Tiny WebAudio synth: no assets, no dependencies.
let ctx: AudioContext | null = null
let enabled = false
try {
  enabled = localStorage.getItem('cf-sound') === '1'
} catch {
  /* private mode */
}

export const soundOn = () => enabled
export function setSound(on: boolean) {
  enabled = on
  try {
    localStorage.setItem('cf-sound', on ? '1' : '0')
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent('cf:sound', { detail: { on } }))
  if (on) {
    get()
    tick()
  }
}

function get(): AudioContext | null {
  if (!enabled) return null
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AC) return null
  ctx ??= new AC()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function tone(freq: number, dur: number, type: OscillatorType, gain: number, when = 0, slideTo?: number) {
  const c = get()
  if (!c) return
  const t = c.currentTime + when
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur)
  g.gain.setValueAtTime(gain, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(c.destination)
  o.start(t)
  o.stop(t + dur + 0.02)
}

function noise(dur: number, gain: number, when = 0) {
  const c = get()
  if (!c) return
  const len = Math.floor(c.sampleRate * dur)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len)
  const s = c.createBufferSource()
  const g = c.createGain()
  g.gain.value = gain
  s.buffer = buf
  s.connect(g).connect(c.destination)
  s.start(c.currentTime + when)
}

export const tick = () => tone(1400, 0.04, 'square', 0.04)
export const scratch = () => noise(0.05, 0.05)
export const inhale = () => tone(180, 0.5, 'sine', 0.05, 0, 320)
export const exhale = () => tone(320, 0.5, 'sine', 0.05, 0, 160)
export const thunk = () => {
  tone(90, 0.28, 'sine', 0.45, 0, 40)
  noise(0.12, 0.25)
}
export const buzz = () => tone(110, 0.25, 'sawtooth', 0.08)
export const chime = () => {
  tone(660, 0.5, 'triangle', 0.08)
  tone(880, 0.6, 'triangle', 0.08, 0.12)
  tone(1320, 0.8, 'triangle', 0.07, 0.26)
}
export const cluck = () => {
  tone(560, 0.07, 'square', 0.05, 0, 330)
  tone(500, 0.08, 'square', 0.05, 0.1, 290)
  tone(420, 0.12, 'square', 0.04, 0.22, 240)
}
