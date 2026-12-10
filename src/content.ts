import type { Certificate } from './api'

export type VerdictKey = 'A' | 'B' | 'C' | 'D' | 'E'

export const VERDICTS: Record<VerdictKey, { cls: string; title: string; stamp: string; line: string; min: number }> = {
  A: {
    cls: 'Class A',
    title: 'Fully Authorized Human',
    stamp: 'APPROVED',
    line: 'Embarrassingly convincing. The Department is unsettled.',
    min: 90,
  },
  B: {
    cls: 'Class B',
    title: 'Certified Human, Standard Issue',
    stamp: 'APPROVED',
    line: 'Unremarkable in every way the law requires.',
    min: 75,
  },
  C: {
    cls: 'Class C',
    title: 'Provisional Human, Pending Snack',
    stamp: 'PROVISIONAL',
    line: 'Granted on the understanding that a snack will be located.',
    min: 60,
  },
  D: {
    cls: 'Class D',
    title: 'Conditional Human (Supervised)',
    stamp: 'CONDITIONAL',
    line: 'Permitted to continue, but someone is going to watch.',
    min: 40,
  },
  E: {
    cls: 'Class E',
    title: 'Probationary Human, Lanyard Required',
    stamp: 'UNDER REVIEW',
    line: 'Technically a person. The paperwork was very close.',
    min: 0,
  },
}

export const verdictFor = (score: number): VerdictKey =>
  score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 60 ? 'C' : score >= 40 ? 'D' : 'E'

export const computeScore = (c1: number, c2: number, c3: number) => Math.round(0.3 * c1 + 0.3 * c2 + 0.4 * c3)

export const REASONS = [
  'Curiosity',
  'Peer pressure',
  'It was this or the Department of Parking',
  'I was told there would be snacks',
  'Prefer not to say (a clerk will guess)',
]

export const ITEMS = [
  { n: 7, name: 'Signature', key: 'c1' as const },
  { n: 12, name: 'Respiration', key: 'c2' as const },
  { n: 19, name: 'Stamping', key: 'c3' as const },
]

export function finding(key: 'c1' | 'c2' | 'c3', v: number): string {
  const tier = v < 45 ? 0 : v < 75 ? 1 : 2
  const t = {
    c1: [
      'Signature too tidy. Resembles a barcode with ambitions.',
      'Adequately illegible. A defensible scrawl.',
      'Gloriously unforgeable. Even you could not repeat it.',
    ],
    c2: [
      'Respiration irregular, or at least theatrical.',
      'Breathes, broadly speaking, in and out.',
      'Lungs convincingly mediocre. Very moving.',
    ],
    c3: [
      'Stamp landed in what we shall call the vicinity.',
      'Stamp landed near enough to be mistaken for intent.',
      'Stamp placed with unsettling confidence.',
    ],
  }
  return t[key][tier]
}

const PERMITTED = [
  'sit in chairs, unsupervised',
  'say “busy” when asked how you are',
  'forget why you walked into a room',
  'wave back at someone who was not waving at you',
  'stand awkwardly near a buffet',
  'hold a pen like a pen',
  'complain about the weather, in person or in writing',
  'pretend to read the terms and conditions',
  'carry one (1) tote bag',
  'nod during conversations you stopped following',
]
const FORBIDDEN = [
  'parallel park',
  'reply-all',
  'make eye contact with pigeons',
  'use the word “synergy” sincerely',
  'assemble flat-pack furniture without witnesses',
  'eat the last biscuit without a vote',
  'operate a self-checkout while confident',
  'win an argument at two in the morning',
  'describe a dream to anyone',
  'call a meeting that could have been an email',
]

export function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function pick(pool: string[], seed: number, n: number): string[] {
  const out: string[] = []
  let s = seed || 1
  while (out.length < n) {
    s = Math.imul(s ^ (s >>> 15), 2246822519) >>> 0
    const item = pool[s % pool.length]
    if (!out.includes(item)) out.push(item)
  }
  return out
}

export function permissions(cert: Certificate) {
  const seed = hash(cert.id ?? cert.name + cert.score)
  return { yes: pick(PERMITTED, seed, 2), no: pick(FORBIDDEN, seed ^ 0x9e3779b9, 2) }
}

export const serialOf = (c: Certificate) => {
  if (c.seq == null) return 'HU-UNFILED'
  const d = new Date(c.created_at)
  const ym = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}`
  return `HU-${ym}-${String(c.seq).padStart(5, '0')}`
}

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
