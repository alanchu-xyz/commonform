import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ApiError, getCertificate, submitApplication } from './api'
import type { Certificate } from './api'
import { VERDICTS, computeScore, serialOf, verdictFor } from './content'
import { ApplicantStep, BreathStep, PartBand, SignatureStep, StampStep } from './steps'
import type { Applicant, SigResult } from './steps'
import { CertificateView, LiveStrip, Processing, Register } from './result'
import * as sfx from './audio'
import { CLOSING, STAGES } from './story'
import { Clerk, Memo, ShooCorner, StatusBar, StoryCtx } from './ui'
import VfxLayer from './integration/VfxLayer'
import { AsciiTransition, CertificateUnveil, SystemBreakdown } from './vfx/commonform-vfx'
import { vfx } from './integration/vfx'
import { music } from './integration/music'
import type { Scene } from './integration/music'

type Step = 'intro' | 'sig' | 'breath' | 'stamp' | 'processing' | 'result' | 'view'

const PARTS: { key: Step[]; letter: string; label: string; title: string }[] = [
  { key: ['intro'], letter: 'A', label: 'Applicant', title: 'Applicant Particulars' },
  { key: ['sig'], letter: 'B', label: 'Signature', title: 'Verification of Signature' },
  { key: ['breath'], letter: 'C', label: 'Respiration', title: 'Demonstration of Respiration' },
  { key: ['stamp'], letter: 'D', label: 'Stamp', title: 'Application of Official Stamp' },
  { key: ['processing', 'result', 'view'], letter: 'E', label: 'Determination', title: 'Determination' },
]

const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) =>
        (Number(c) ^ (Math.random() * 16) >> (Number(c) / 4)).toString(16),
      )

const sharedId = () => new URLSearchParams(window.location.search).get('c')

export default function App() {
  const [step, setStep] = useState<Step>(sharedId() ? 'view' : 'intro')
  const [applicant, setApplicant] = useState<Applicant>({ name: '', isPublic: false, reason: 0 })
  const [scores, setScores] = useState({ c1: 0, c2: 0, c3: 0 })
  const [sig, setSig] = useState<SigResult>({ c1: 0, image: null, ascii: [] })
  const [cert, setCert] = useState<Certificate | null>(null)
  const [ready, setReady] = useState(false)
  const [subError, setSubError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [viewState, setViewState] = useState<'loading' | 'ok' | 'missing' | 'error'>('loading')
  const [sound, setSound] = useState(sfx.soundOn())
  useEffect(() => {
    const off = sfx.onSoundChange(setSound)
    const detach = sfx.attachAmbient()
    return () => {
      off()
      detach()
    }
  }, [])
  const [copied, setCopied] = useState('')
  const headRef = useRef<HTMLHeadingElement>(null)
  const submitted = useRef(-1)
  const requestId = useRef('')
  const [asc, setAsc] = useState(false)
  const [unveil, setUnveil] = useState(false)
  const [brk, setBrk] = useState(false)
  const unveiled = useRef(false)
  const supRef = useRef(0)
  const [supLevel, setSupLevel] = useState(0)
  const story = useMemo(
    () => ({
      supLevel,
      ask: () => {
        supRef.current = Math.min(supRef.current + 1, 5)
        setSupLevel(supRef.current)
        return supRef.current
      },
    }),
    [supLevel],
  )
  const pending = useRef<Certificate | null>(null)

  const go = (s: Step) => {
    setStep(s)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }

  useEffect(() => {
    headRef.current?.focus({ preventScroll: true })
  }, [step])

  /* Story events -> original audio engine (no-ops while muted). */
  useEffect(() => {
    const onStinger = (e: Event) => {
      const n = (e as CustomEvent).detail.name as string
      if (n === 'peak-1') sfx.chime()
      else if (n === 'peak-2' || n === 'peak-3' || n === 'chicken') sfx.cluck()
      else if (n === 'peak-4') sfx.audio.carriage()
    }
    window.addEventListener('cf:stinger', onStinger)
    return () => window.removeEventListener('cf:stinger', onStinger)
  }, [])

  // the filing screen opens with the system falling over; the certificate is unveiled on arrival
  useEffect(() => {
    if (step === 'processing') setBrk(true)
    if (step === 'result' && cert && !cert.unfiled && !unveiled.current) {
      unveiled.current = true
      const t = window.setTimeout(() => setUnveil(true), 350)
      return () => window.clearTimeout(t)
    }
  }, [step, cert])

  /* Integration events for the soundtrack / VFX work (no-ops unless something listens). */
  useEffect(() => {
    const scene: Record<Step, Scene> = { intro: 'intro', sig: 'signature', breath: 'breath', stamp: 'stamp', processing: 'filing', result: 'certificate', view: 'certificate' }
    music.scene(scene[step])
    const integrity = STAGES[PARTS.findIndex((p) => p.key.includes(step))].integrity
    vfx('collapse', { integrity })
    sfx.setChaos(1 - integrity / 100) // soundtrack escalates with the Department's collapse
    if (step === 'result' || step === 'view') vfx('certificate-reveal')
  }, [step])

  /* Shared certificate link: ?c=<uuid> */
  useEffect(() => {
    const id = sharedId()
    if (!id) return
    if (!/^[0-9a-f-]{36}$/i.test(id)) {
      setViewState('missing')
      return
    }
    getCertificate(id)
      .then((c) => {
        if (c) {
          setCert(c)
          setViewState('ok')
        } else setViewState('missing')
      })
      .catch(() => setViewState('error'))
  }, [])

  /* File the application when entering the processing step (once per attempt). */
  useEffect(() => {
    if (step !== 'processing' || submitted.current === attempt) return
    submitted.current = attempt
    setReady(false)
    setSubError(null)
    const min = new Promise((r) => setTimeout(r, 5400))
    submitApplication({ name: applicant.name, isPublic: applicant.isPublic, reason: applicant.reason, ...scores, requestId: requestId.current })
      .then(async (c) => {
        await min
        pending.current = c
        setReady(true)
      })
      .catch(async (e: unknown) => {
        await min
        sfx.buzz()
        setSubError(
          e instanceof ApiError
            ? e.message === 'invalid name'
              ? 'The register rejected that name (letters, numbers, spaces and . \' - only; no links). Start over with a different one, or take an unfiled copy.'
              : e.message
            : 'The filing system jammed.',
        )
      })
  }, [step, attempt, applicant, scores])

  // processing -> certificate goes through the ASCII transition; the page swaps at its black midpoint
  const finished = useCallback(() => {
    if (pending.current) setAsc(true)
  }, [])

  const unfiled = () => {
    const score = computeScore(scores.c1, scores.c2, scores.c3)
    setCert({
      id: null,
      seq: null,
      created_at: new Date().toISOString(),
      name: applicant.name,
      reason: applicant.reason,
      ...scores,
      score,
      verdict: verdictFor(score),
      total: 0,
      beaten: 0,
      unfiled: true,
    })
    go('result')
  }

  const restart = () => {
    if (sharedId()) window.history.replaceState(null, '', window.location.pathname)
    pending.current = null
    unveiled.current = false
    setUnveil(false)
    submitted.current = -1
    setCert(null)
    setSig({ c1: 0, image: null, ascii: [] })
    setScores({ c1: 0, c2: 0, c3: 0 })
    setAttempt((a) => a + 1)
    setViewState('loading')
    go('intro')
  }

  const link = cert?.id ? `${window.location.origin}/?c=${cert.id}` : ''
  const shareText = cert ? `I have been granted “${VERDICTS[cert.verdict].title}” (${cert.score}/100) by the Department of Personhood.` : ''
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied('Link copied. Hand it to a witness.')
    } catch {
      setCopied(link)
    }
  }
  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'My Certificate of Permission to Be Human', text: shareText, url: link })
        return
      } catch {
        /* cancelled */
      }
    }
    void copy()
  }

  const partIdx = PARTS.findIndex((p) => p.key.includes(step))
  const part = PARTS[partIdx]
  const stage = STAGES[partIdx]
  const showSheetHead = step !== 'result' && step !== 'view'

  return (
    <StoryCtx.Provider value={story}>
    <div className="page">
      <VfxLayer />
      <SystemBreakdown active={brk} durationMs={2400} intensity={0.6} resolution="FILING RESTORED" onComplete={() => setBrk(false)} />
      <AsciiTransition
        active={asc}
        caption="DETERMINATION ISSUED. PLEASE REMAIN CALM"
        consumeMs={650}
        holdMs={200}
        revealMs={650}
        onPhaseChange={(p) => {
          if (p === 'consume') sfx.audio.ascii('in')
          else if (p === 'reveal') sfx.audio.ascii('out')
        }}
        onMidpoint={() => {
          if (pending.current) {
            setCert(pending.current)
            go('result')
          }
        }}
        onComplete={() => setAsc(false)}
      />
      {cert && step === 'result' && !cert.unfiled && (
        <CertificateUnveil
          open={unveil}
          holderName={cert.name}
          certificateNo={serialOf(cert)}
          title="Permission to Be Human"
          department="Department of Personhood"
          signatory="Gerald, Acting Director (Poultry)"
          stampText={VERDICTS[cert.verdict].stamp.replace(' ', '\n')}
          onStampImpact={() => {
            sfx.thunk()
            sfx.audio.approve()
          }}
          onDismiss={() => setUnveil(false)}
          actions={
            <button className="btn" onClick={() => setUnveil(false)}>
              View my certificate →
            </button>
          }
        />
      )}
      <header className="top">
        <span>{stage.header}</span>
        <button
          className="soundtoggle"
          aria-pressed={sound}
          onClick={() => {
            void sfx.toggleSound()
          }}
        >
          Sound: {sound ? 'On' : 'Off'}
        </button>
      </header>

      <main className={'sheet' + (step === 'intro' ? '' : ' compact')} data-collapse={partIdx}>
        <div className="masthead">
          <div className="formno" aria-hidden="true">
            <b>FORM HU-1</b>
            <span>REV. 12-26</span>
            <span>Cat. No. 0000-HUMAN</span>
          </div>
          <h1>
            Application for <em>Permission</em> to Be&nbsp;Human
          </h1>
          {step === 'intro' && (
            <>
              <p className="lead">
                Complete all items in blue or black ink, or in the ink of your own conscience. Do not fold, staple, or ask
                what the Department is for.
              </p>
              <p className="burden">
                <b>Public burden statement:</b> completing this form takes about three minutes and one small existential
                crisis. Three items require physical effort. Accommodations are available for each.
              </p>
              <LiveStrip />
              <div className="stamp-mark" aria-hidden="true">
                NOT YET
                <br />
                APPROVED
              </div>
            </>
          )}
        </div>

        <ol className="progress" aria-label="Form progress">
          {PARTS.map((p, i) => (
            <li key={p.letter} className={i < partIdx ? 'done' : i === partIdx ? 'now' : ''} aria-current={i === partIdx ? 'step' : undefined}>
              <b>{i < partIdx ? '✕' : p.letter}</b>
              <span>{p.label}</span>
            </li>
          ))}
        </ol>

        <StatusBar stage={stage} />

        <div className="stage" key={step}>
          {showSheetHead && (
            <>
              <PartBand letter={part.letter} title={part.title} />
              {step !== 'processing' && <Memo stage={stage} />}
              <h2 className="sr" tabIndex={-1} ref={headRef}>
                Part {part.letter}: {part.title}
              </h2>
            </>
          )}

          {step === 'intro' && (
            <ApplicantStep
              initial={applicant}
              onDone={(a) => {
                setApplicant(a)
                go('sig')
              }}
            />
          )}
          {step === 'sig' && (
            <SignatureStep
              name={applicant.name}
              reason={applicant.reason}
              onDone={(r) => {
                setSig(r)
                setScores((s) => ({ ...s, c1: r.c1 }))
                go('breath')
              }}
            />
          )}
          {step === 'breath' && (
            <BreathStep
              onDone={(c2) => {
                setScores((s) => ({ ...s, c2 }))
                go('stamp')
              }}
            />
          )}
          {step === 'stamp' && (
            <StampStep
              onDone={(c3) => {
                setScores((s) => ({ ...s, c3 }))
                requestId.current = newId() // one id per application: retries can never double-file
                setAttempt((a) => a + 1)
                go('processing')
              }}
            />
          )}
          {step === 'processing' && (
            <Processing
              ascii={sig.ascii}
              ready={ready}
              error={subError}
              onFinished={finished}
              onRetry={() => setAttempt((a) => a + 1)}
              onUnfiled={unfiled}
            />
          )}

          {step === 'view' && viewState === 'loading' && (
            <p className="hint pad">
              <span className="sr">Retrieving certificate</span>Retrieving certificate from the archive…
            </p>
          )}
          {step === 'view' && (viewState === 'missing' || viewState === 'error') && (
            <div className="pad">
              <h2 className="h2" tabIndex={-1} ref={headRef}>
                {viewState === 'missing' ? 'Certificate not found' : 'Archive unreachable'}
              </h2>
              <p className="instr">
                {viewState === 'missing'
                  ? 'No such certificate is on file. It may have been forged, or merely mistyped.'
                  : 'The archive could not be reached just now. Please try again in a moment.'}
              </p>
              <div className="actions">
                <button className="btn" onClick={restart}>
                  Apply for your own →
                </button>
              </div>
            </div>
          )}

          {(step === 'result' || (step === 'view' && viewState === 'ok')) && cert && (
            <>
              <div className="result-head">
                <h2 className="sr" tabIndex={-1} ref={headRef}>
                  Your certificate
                </h2>
                <p className="kicker">{step === 'view' ? 'A certificate has been shared with you' : 'Determination: application processed'}</p>
              </div>
              <Memo stage={stage} />
              {step === 'result' && (
                <div className="item clerk-item">
                  <Clerk text={CLOSING[cert.unfiled ? 'U' : cert.verdict]} />
                </div>
              )}
              <CertificateView cert={cert} image={step === 'result' ? sig.image : null} />
              <div className="actions share">
                {cert.id && (
                  <>
                    <button className="btn" onClick={share}>
                      Share certificate
                    </button>
                    <button className="btn ghost" onClick={copy}>
                      Copy link
                    </button>
                  </>
                )}
                <button className="btn ghost" onClick={() => window.print()}>
                  Print / save PDF
                </button>
                <button className="btn ghost" onClick={restart}>
                  {step === 'view' ? 'Apply for your own →' : 'File another application'}
                </button>
              </div>
              {copied && (
                <p className="hint" role="status">
                  {copied}
                </p>
              )}
              <ShooCorner />
              <Register cert={cert} refreshKey={cert.id} />
            </>
          )}
        </div>

        <footer className="foot">
          <span>Form HU-1 (REV. 12-26). Previous editions are obsolete, as are you.</span>
          <span>A comedy. Scores are casual, unverified game results, not a measure of anything real.</span>
        </footer>
      </main>
    </div>
    </StoryCtx.Provider>
  )
}
