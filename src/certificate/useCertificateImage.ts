import { useEffect, useState } from 'react'
import type { Certificate } from '../api'
import { renderCertificate } from './render'
import type { RenderedCertificate } from './render'

export type ImageState =
  | { status: 'rendering' }
  | { status: 'error'; error: string }
  | { status: 'ready'; rendered: RenderedCertificate; file: File; url: string }

/**
 * Renders the keepsake PNG once per certificate, as soon as it is on screen, so that "Share" and
 * "Download" are instant (native share sheets require an unexpired user gesture).
 */
export function useCertificateImage(cert: Certificate, signatureDataUrl: string | null): ImageState {
  const [state, setState] = useState<ImageState>({ status: 'rendering' })
  const key = `${cert.id ?? 'unfiled'}|${cert.name}|${cert.score}|${cert.total}|${cert.beaten}|${signatureDataUrl ? signatureDataUrl.length : 0}`

  useEffect(() => {
    let cancelled = false
    let url = ''
    setState({ status: 'rendering' })
    renderCertificate(cert, signatureDataUrl)
      .then((rendered) => {
        if (cancelled) return
        url = URL.createObjectURL(rendered.blob)
        const file = new File([rendered.blob], rendered.fileName, { type: 'image/png' })
        setState({ status: 'ready', rendered, file, url })
      })
      .catch((e: unknown) => {
        if (!cancelled) setState({ status: 'error', error: e instanceof Error ? e.message : 'Could not render the certificate image.' })
      })
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
    // `key` captures every field the render depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return state
}
