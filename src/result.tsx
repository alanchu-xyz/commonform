import { useCallback, useEffect, useRef, useState } from 'react'
import { getLeaderboard, getStats } from './api'
import type { Certificate, LeaderRow, Stats } from './api'
import { ITEMS, REASONS, VERDICTS, finding, permissions, serialOf } from './content'
import type { VerdictKey } from './content'
import * as sfx from './audio'
import Chicken from './integration/Chicken'
import { vfx } from './integration/vfx'
import { music } from './integration/music'
import { ASCII_CHICKEN, SIGNOFF, chickenStatus } from './story'

/* ───────────────────────── ASCII processing screen ───────────────────────── */

const LINES = [
  'Consulting the Committee of Elbows',
  'Weighing signature against gravity',
  'Measuring breath against Regulation 4(b)',
  'Cross-referencing stamp with the Ministry of Ink',
  'Collating with “Human, Approximate”',
  'Asking a supervisor who is on lunch',
]
const SPIN = ['|', '/', '-', '\\']

export function Processing({
  ascii,
  ready,
  error,
  onFinished,
  onRetry,
  onUnfiled,
}: {
  ascii: string[]
  ready: boolean
  error: string | null
  onFinished: () => void
  onRetry: () => void
  onUnfiled: () => void
}) {
  const [pct, setPct] = useState(0)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (error) return
    const id = setInterval(() => {
      setTick((t) => t + 1)
      setPct((p) => (ready ? Math.min(100, p + 6) : Math.min(92, p + 1.15)))
    }, 60)
    return () => clearInterval(id)
  }, [ready, error])

  // Comedic peak 4: the supervisor sign-off reveals the Acting Director.
  const revealed = useRef(false)
  useEffect(() => {
    if (pct >= 45 && !revealed.current && !error) {
      revealed.current = true
      vfx('peak', { n: 4 })
      vfx('chicken-enter', { part: 'E' })
      music.stinger('peak-4')
      sfx.cluck()
    }
  }, [pct, error])

  useEffect(() => {
    if (pct >= 100 && ready && !error) {
      sfx.chime()
      onFinished()
    }
  }, [pct, ready, error, onFinished])

  const bar = 24
  const filled = Math.round((pct / 100) * bar)
  const shown = Math.min(ascii.length, Math.ceil((pct / 100) * ascii.length * 1.25))
  const line = LINES[Math.min(LINES.length - 1, Math.floor(pct / (100 / LINES.length)))]

  if (error) {
    return (
      <div className="processing">
        <pre className="ascii" aria-hidden="true">{`+----------------------------------+
|  X  FILING SYSTEM JAMMED  X      |
+----------------------------------+`}</pre>
        <p className="alert" role="alert">
          {error}
        </p>
        <p className="instr">Your results are safe in this browser. You may try the register again, or take an unfiled copy, which cannot be ranked or shared.</p>
        <div className="actions">
          <button className="btn" onClick={onRetry}>
            Retry filing
          </button>
          <button className="btn ghost" onClick={onUnfiled}>
            Take unfiled copy
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="processing" role="status" aria-live="polite">
      <span className="sr">Filing your application. Please wait.</span>
      <pre className="ascii" aria-hidden="true">
        {`FILING ${SPIN[tick % 4]} [${'#'.repeat(filled)}${'-'.repeat(bar - filled)}] ${String(Math.round(pct)).padStart(3, ' ')}%\n> ${line}${'.'.repeat(tick % 4)}`}
      </pre>
      {ascii.length > 0 && (
        <pre className="ascii sig-ascii" aria-hidden="true">
          {`  DIGITISING SIGNATURE FOR THE ARCHIVE\n${ascii.slice(0, shown).join('\n')}`}
        </pre>
      )}
      {pct >= 45 && (
        <pre className="ascii chk-ascii" aria-hidden="true">
          {`${ASCII_CHICKEN.join('\n')}\n\n${SIGNOFF.slice(0, pct < 56 ? 1 : pct < 68 ? 2 : pct < 80 ? 3 : 4).join('\n')}`}
        </pre>
      )}
    </div>
  )
}

/* ───────────────────────── Certificate ───────────────────────── */

export function CertificateView({ cert, image }: { cert: Certificate; image: string | null }) {
  const v = VERDICTS[cert.verdict]
  const perm = permissions(cert)
  const date = new Date(cert.created_at).toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' })
  return (
    <article className="cert" id="certificate" aria-label="Certificate of permission to be human">
      <div className="cert-frame">
        <div className="cert-top">
          <span>Department of Personhood</span>
          <span>No. {serialOf(cert)}</span>
        </div>
        <p className="cert-kicker">Form HU-1 · Certificate of</p>
        <h2 className="cert-h">Permission to Be Human</h2>
        <p className="cert-small">This is to certify that</p>
        <p className="cert-name">{cert.name}</p>
        <p className="cert-small">having filed the above Application, and having been observed doing so, is hereby recognised as</p>
        <p className="cert-title">{v.title}</p>
        <p className="cert-class">
          {v.cls} · Humanity Index {cert.score}/100
        </p>
        <p className="cert-line">{v.line}</p>

        <ul className="findings">
          {ITEMS.map((it) => (
            <li key={it.key}>
              <span className="f-lab">
                Item {it.n} · {it.name}
              </span>
              <span className="f-bar" aria-hidden="true">
                <i style={{ width: `${cert[it.key]}%` }} />
              </span>
              <b>{cert[it.key]}</b>
              <span className="f-txt">{finding(it.key, cert[it.key])}</span>
            </li>
          ))}
        </ul>

        <div className="perms">
          <p>
            <b>Permitted to:</b> {perm.yes.join('; ')}.
          </p>
          <p>
            <b>Not permitted to:</b> {perm.no.join('; ')}.
          </p>
          <p>
            <b>Stated motive:</b> {REASONS[cert.reason] ?? REASONS[4]}.
          </p>
          <p>
            <b>Chicken status:</b> {chickenStatus(cert.c3)}.
          </p>
        </div>

        <div className="countersign">
          <Chicken pose="stare" size={64} />
          <div className="cs-main">
            <svg viewBox="0 0 160 40" width="160" height="40" aria-hidden="true">
              <path
                d="M6 30 L16 8 L22 30 L32 10 M40 30 C 40 12, 56 12, 54 28 C 54 36, 44 36, 46 28 M66 8 L66 32 M66 20 C 76 12, 84 14, 82 24 M92 32 L104 8 L112 32 M100 22 H108 M124 30 C 130 8, 150 14, 138 22 C 150 28, 136 38, 126 32"
                fill="none"
                stroke="#1f3fb0"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <small>Countersigned: Gerald, Acting Director (Poultry)</small>
          </div>
          <p className="cs-note">
            Approved under Emergency Poultry Regulation 1, the only regulation still in force, by the Department’s sole
            remaining signatory.
          </p>
        </div>

        <div className="cert-foot">
          <div className="sigfile">
            {image ? <img src={image} alt={`Signature of ${cert.name}`} /> : <span className="sigfile-na">Signature on file at Head Office</span>}
            <small>Signature of applicant</small>
          </div>
          <div className="cert-date">
            <b>{date}</b>
            <small>Date of issue</small>
          </div>
        </div>
        <p className="cert-fine">*Casual game result, unverified and for entertainment only. Humanity not guaranteed. Valid until disproven. Not accepted at border crossings, bars, or family dinners.</p>
        <div className={'seal ' + (cert.unfiled ? 'unfiled' : 'v' + cert.verdict)} aria-hidden="true">
          {cert.unfiled ? 'UNFILED COPY' : v.stamp}
        </div>
      </div>
    </article>
  )
}

/* ───────────────────────── Register (live statistics) ───────────────────────── */

export function useRegister(refreshKey: unknown) {
  const [state, setState] = useState<{ stats: Stats; board: LeaderRow[] } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const load = useCallback(() => {
    setLoading(true)
    setError(null)
    Promise.all([getStats(), getLeaderboard(10)])
      .then(([stats, board]) => setState({ stats, board }))
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [load, refreshKey])
  return { state, error, loading, reload: load }
}

export function LiveStrip() {
  const { state, error, loading, reload } = useRegister(null)
  useEffect(() => {
    const id = setInterval(reload, 20000)
    return () => clearInterval(id)
  }, [reload])
  let body: React.ReactNode
  if (state) {
    const t = state.stats.total
    body =
      t === 0 ? (
        <span>The register is empty. You may be the first applicant. Please do not let it go to your head.</span>
      ) : (
        <span>
          <b>{t.toLocaleString()}</b> {t === 1 ? 'application' : 'applications'} on file · mean Humanity Index{' '}
          <b>{state.stats.avg_score}</b>/100
        </span>
      )
  } else if (error) {
    body = (
      <span>
        The register is unreachable (the clerk is at lunch). <button className="link inline" onClick={reload}>Ring again</button>
      </span>
    )
  } else {
    body = <span>Consulting the register…</span>
  }
  return (
    <p className="live" aria-live="polite" aria-busy={loading}>
      <span className={'dot' + (state ? ' ok' : error ? ' bad' : '')} aria-hidden="true" /> {body}
    </p>
  )
}

const KEYS: VerdictKey[] = ['A', 'B', 'C', 'D', 'E']

export function Register({ cert, refreshKey }: { cert: Certificate; refreshKey: unknown }) {
  const { state, error, loading, reload } = useRegister(refreshKey)
  const pct = cert.total > 1 ? Math.round((100 * cert.beaten) / (cert.total - 1)) : null

  return (
    <section className="register" aria-label="Public Register">
      <div className="band">
        <span>
          Part E — <span className="band-title">The Public Register</span>
        </span>
        <span className="band-note">live · casual game results</span>
      </div>

      {!cert.unfiled && (
        <p className="rank">
          {pct == null ? (
            <>You are Applicant No. 1. Statistics are, for now, entirely you.</>
          ) : (
            <>
              More human than <b>{pct}%</b> of the {(cert.total - 1).toLocaleString()} other{' '}
              {cert.total - 1 === 1 ? 'applicant' : 'applicants'} on file.
            </>
          )}
        </p>
      )}
      {cert.unfiled && <p className="rank">This copy was not filed, so it has no rank. Bureaucracy giveth, and the network taketh away.</p>}

      {loading && !state && <p className="hint">Consulting the register…</p>}
      {error && (
        <p className="alert" role="alert">
          {error}{' '}
          <button className="link inline" onClick={reload}>
            Try again
          </button>
        </p>
      )}

      <p className="disclaimer">
        These are casual game results from real submissions. Scores are calculated from what each browser reports, so
        they are unverified and easy to influence. They are for fun and do not measure any real ability, humanity
        included.
      </p>
      {state && (
        <div className="reg-grid">
          <div>
            <h3 className="h3">Verdicts issued</h3>
            <ul className="dist">
              {KEYS.map((k) => {
                const n = state.stats.verdicts[k]
                const w = state.stats.total ? (n / state.stats.total) * 100 : 0
                return (
                  <li key={k} className={cert.verdict === k && !cert.unfiled ? 'me' : ''}>
                    <span className="d-lab">
                      {VERDICTS[k].cls}
                      {cert.verdict === k && !cert.unfiled ? ' ← you' : ''}
                    </span>
                    <span className="d-bar" aria-hidden="true">
                      <i style={{ width: `${Math.max(w, n ? 2 : 0)}%` }} />
                    </span>
                    <b>{n}</b>
                  </li>
                )
              })}
            </ul>
            <h3 className="h3">Average by item</h3>
            <ul className="dist">
              {ITEMS.map((it) => {
                const avg = state.stats[('avg_' + it.key) as 'avg_c1']
                return (
                  <li key={it.key}>
                    <span className="d-lab">{it.name}</span>
                    <span className="d-bar" aria-hidden="true">
                      <i style={{ width: `${avg}%` }} />
                      {!cert.unfiled && <em style={{ left: `${cert[it.key]}%` }} title="you" />}
                    </span>
                    <b>{avg}</b>
                  </li>
                )
              })}
            </ul>
            <p className="hint">Tick mark shows where you landed.</p>
          </div>
          <div>
            <h3 className="h3">Highest scores on file</h3>
            {state.board.length === 0 ? (
              <p className="hint">No entries yet.</p>
            ) : (
              <ol className="board">
                {state.board.map((r) => (
                  <li key={r.seq} className={r.seq === cert.seq ? 'me' : ''}>
                    <span className="b-rank">{r.rank}</span>
                    <span className="b-name">{r.display_name}</span>
                    <span className="b-cls">{VERDICTS[r.verdict as VerdictKey]?.cls}</span>
                    <b>{r.score}</b>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
