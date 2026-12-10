// Pure data → presentation model for the keepsake certificate.
// Everything here is derived from the fields get_certificate / submit_application already return
// (name, reason, c1..c3, score, verdict, seq, created_at, total, beaten). Nothing is invented:
// when a fact is unavailable (unfiled copy, empty register) the model says so instead of guessing.
import type { Certificate } from '../api'
import { ITEMS, REASONS, VERDICTS, finding, hash, permissions, pick, serialOf } from '../content'
import { chickenStatus } from '../story'

export type ItemKey = 'c1' | 'c2' | 'c3'

export interface Finding {
  n: number
  name: string
  key: ItemKey
  value: number
  text: string
}

export interface CertificateModel {
  name: string
  serial: string
  unfiled: boolean
  verdict: Certificate['verdict']
  cls: string
  title: string
  stamp: string
  line: string
  score: number
  date: string
  findings: Finding[]
  /** Highest / lowest of the three real item scores; null when all three are equal. */
  strongest: Finding | null
  weakest: Finding | null
  /** e.g. "Class B · Stamping Division" – built from the real verdict and best item. */
  designation: string
  /** One sentence about the real ranking, or an honest absence of one. */
  rank: { pct: number | null; others: number; text: string }
  permitted: string
  forbidden: string
  motive: string
  chicken: string
  finePrint: string[]
  fileName: string
}

/** The one line that is always printed, because it is true. */
export const HONEST_FINE_PRINT =
  '*Casual game result, unverified and for entertainment only. It measures no real ability, humanity included.'

const FINE_PRINT_POOL = [
  'Valid until disproven. Not accepted at border crossings, bars, or family dinners.',
  'The Department accepts no liability for chickens, whether authorised or otherwise.',
  'Humanity not guaranteed. Results may vary with snacks.',
  'Void if folded, laminated, framed above a toilet, or shown to a supervisor.',
  'Does not entitle the holder to parking. The Department has never had that office.',
  'Gerald signs in a personal capacity and under protest.',
  'Do not operate heavy machinery, or a self-checkout, on the strength of this certificate.',
  'Replacement certificates are issued from the drawer. The drawer has been reassigned.',
  'Previous editions are obsolete, as are you.',
  'Any resemblance to a legal document is a coincidence and a cry for help.',
  'Reading this paragraph in full entitles you to nothing.',
  'The seal is genuine in the sense that it is definitely a seal.',
]

export const UNFILED_FINE_PRINT = 'UNFILED COPY: not entered on the register, so it carries no serial number or rank.'

export function formatDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  // Same format the on-screen certificate uses.
  return d.toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' })
}

export function rankOf(c: Pick<Certificate, 'total' | 'beaten' | 'unfiled'>) {
  if (c.unfiled || !(c.total >= 1)) {
    return { pct: null, others: 0, text: 'This copy was not filed, so it has no rank.' }
  }
  const others = c.total - 1
  if (others === 0) return { pct: null, others, text: 'Applicant No. 1. Statistics are, for now, entirely you.' }
  // Same arithmetic as the Public Register panel in result.tsx.
  const pct = Math.round((100 * c.beaten) / others)
  return {
    pct,
    others,
    text: `More human than ${pct}% of the ${others.toLocaleString('en-CA')} other ${others === 1 ? 'applicant' : 'applicants'} on file at time of printing.${pct === 0 ? ' The Department calls this “room to grow”.' : ''}`,
  }
}

export function buildModel(cert: Certificate): CertificateModel {
  const v = VERDICTS[cert.verdict]
  const findings: Finding[] = ITEMS.map((it) => ({
    n: it.n,
    name: it.name,
    key: it.key,
    value: cert[it.key],
    text: finding(it.key, cert[it.key]),
  }))
  const hi = Math.max(...findings.map((f) => f.value))
  const lo = Math.min(...findings.map((f) => f.value))
  const strongest = hi === lo ? null : findings.find((f) => f.value === hi)!
  const weakest = hi === lo ? null : [...findings].reverse().find((f) => f.value === lo)!
  const perm = permissions(cert)
  const seed = hash((cert.id ?? cert.name + cert.score) + ':fine')
  const unfiled = !!cert.unfiled || cert.seq == null
  const serial = serialOf(cert)
  return {
    name: cert.name,
    serial,
    unfiled,
    verdict: cert.verdict,
    cls: v.cls,
    title: v.title,
    stamp: unfiled ? 'UNFILED COPY' : v.stamp,
    line: v.line,
    score: cert.score,
    date: formatDate(cert.created_at),
    findings,
    strongest,
    weakest,
    designation: strongest ? `${v.cls} · ${strongest.name} Division` : `${v.cls} · General Division`,
    rank: rankOf({ ...cert, unfiled }),
    permitted: perm.yes.join('; '),
    forbidden: perm.no.join('; '),
    motive: REASONS[cert.reason] ?? REASONS[4],
    chicken: chickenStatus(cert.c3),
    finePrint: [HONEST_FINE_PRINT, ...pick(FINE_PRINT_POOL, seed, 2), ...(unfiled ? [UNFILED_FINE_PRINT] : [])],
    // No personal name in file names; the serial is already the public identifier.
    fileName: unfiled ? 'commonform-certificate-unfiled.png' : `commonform-certificate-${serial.toLowerCase()}.png`,
  }
}

/** Share copy. Keeps the original sentence and appends the real rank when there is one. */
export function shareTextFor(cert: Certificate): string {
  const base = `I have been granted “${VERDICTS[cert.verdict].title}” (${cert.score}/100) by the Department of Personhood.`
  const r = rankOf(cert)
  return r.pct != null ? `${base} More human than ${r.pct}% of other applicants.` : base
}
