import { useState } from 'react'
import type { Certificate } from '../api'
import { VERDICTS } from '../content'
import { shareTextFor } from './model'
import { canCopyImage, copyImage, copyText, downloadBlob, shareCertificate } from './share'
import { useCertificateImage } from './useCertificateImage'
import './certificate.css'

/**
 * "Keepsake edition": the downloadable PNG, plus share / copy / download actions.
 * Drop-in below <CertificateView/>. Pass `signature` (the data URL held in App state) when available.
 */
export function Keepsake({ cert, signature }: { cert: Certificate; signature: string | null }) {
  const img = useCertificateImage(cert, signature)
  const [note, setNote] = useState('')
  const [manual, setManual] = useState('')
  const [busy, setBusy] = useState(false)

  // Shared links keep exactly the existing shape: <origin>/?c=<uuid>
  const link = cert.id ? `${window.location.origin}/?c=${cert.id}` : ''
  const text = shareTextFor(cert)
  const ready = img.status === 'ready'

  const announce = (m: string) => {
    setNote(m)
    setManual('')
  }

  const onShare = async () => {
    if (busy) return
    setBusy(true)
    const r = await shareCertificate({
      title: 'My Certificate of Permission to Be Human',
      text,
      url: link || undefined,
      file: ready ? img.file : null,
    })
    setBusy(false)
    if (r.outcome === 'cancelled') return setNote('')
    setNote(r.message)
    setManual(r.manualText ?? '')
  }

  const onDownload = () => {
    if (!ready) return
    downloadBlob(img.rendered.blob, img.rendered.fileName)
    announce('Saved. Frame it, or do not.')
  }

  const onCopyLink = async () => {
    if (!link) return
    if (await copyText(link)) announce('Link copied. Hand it to a witness.')
    else {
      setNote('This browser would not let us copy. Select the link below.')
      setManual(link)
    }
  }

  const onCopyImage = async () => {
    if (!ready) return
    announce((await copyImage(img.rendered.blob)) ? 'Certificate image copied.' : 'This browser would not copy the image. Use Download instead.')
  }

  return (
    <section className="keepsake" aria-label="Keepsake edition">
      <div className="band">
        <span>
          Keepsake — <span className="band-title">Framed Edition</span>
        </span>
        <span className="band-note">PNG · {VERDICTS[cert.verdict].cls}</span>
      </div>

      <figure className="ks-frame" aria-busy={img.status === 'rendering'}>
        {img.status === 'ready' && (
          <img src={img.url} width={img.rendered.width} height={img.rendered.height} alt={img.rendered.alt} decoding="async" />
        )}
        {img.status === 'rendering' && (
          <div className="ks-wait" role="status">
            The Department’s printing press is warming up…
          </div>
        )}
        {img.status === 'error' && (
          <div className="ks-wait" role="alert">
            {img.error} You can still print this page with the button below.
          </div>
        )}
        <figcaption className="hint">On a phone, press and hold the certificate to save it, or use the buttons.</figcaption>
      </figure>

      <div className="ks-actions">
        <button className="btn ks-primary" onClick={onShare} disabled={busy || (!link && !ready)}>
          Share certificate
        </button>
        <button className="btn ghost" onClick={onDownload} disabled={!ready}>
          Download PNG
        </button>
        {link && (
          <button className="btn ghost" onClick={onCopyLink}>
            Copy link
          </button>
        )}
        {canCopyImage() && (
          <button className="btn ghost" onClick={onCopyImage} disabled={!ready}>
            Copy image
          </button>
        )}
      </div>

      <p className="hint ks-note" role="status" aria-live="polite">
        {note}
      </p>
      {manual && <input className="ks-manual" readOnly value={manual} aria-label="Text to copy" onFocus={(e) => e.currentTarget.select()} />}
      {cert.unfiled && <p className="hint ks-note">This copy was not filed, so it has no shareable link. The image is yours to keep.</p>}
    </section>
  )
}
