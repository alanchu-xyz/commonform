// Sharing and saving the keepsake. Every step feature-detects and degrades:
//   file share (mobile sheets)  →  link share  →  clipboard (image / text)  →  legacy copy  →  show the text.
// Nothing here changes what a shared link is: it is still `${origin}/?c=<uuid>`.

export type ShareOutcome =
  | 'shared-image' // native sheet with the PNG attached
  | 'shared-link' // native sheet, link + text only
  | 'copied-text' // clipboard fallback: message + link
  | 'copied-image' // clipboard fallback: PNG
  | 'cancelled' // user dismissed the native sheet
  | 'manual' // nothing worked; the caller should display `text`
  | 'downloaded'

export interface ShareInput {
  title: string
  text: string
  /** Absent for unfiled copies: they have no shareable URL. */
  url?: string
  file?: File | null
}

export interface ShareResult {
  outcome: ShareOutcome
  message: string
  /** Set when the caller must show the text itself (outcome === 'manual'). */
  manualText?: string
}

const isAbort = (e: unknown) => e instanceof DOMException && e.name === 'AbortError'

/** Can this browser attach the PNG to a native share sheet? */
export function canShareFile(file: File | null | undefined): boolean {
  if (!file || typeof navigator === 'undefined' || typeof navigator.share !== 'function') return false
  try {
    return typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })
  } catch {
    return false
  }
}

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    /* fall through to the legacy path */
  }
  // Legacy path: insecure contexts and older WebViews.
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none'
    document.body.appendChild(ta)
    ta.select()
    ta.setSelectionRange(0, text.length)
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  } catch {
    return false
  }
}

export function canCopyImage(): boolean {
  return typeof ClipboardItem !== 'undefined' && typeof navigator !== 'undefined' && !!navigator.clipboard?.write
}

/** Copy the PNG itself. Accepts a promise so Safari keeps the user gesture while the image is still rendering. */
export async function copyImage(blob: Blob | Promise<Blob>): Promise<boolean> {
  if (!canCopyImage()) return false
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
    return true
  } catch {
    return false
  }
}

export async function shareCertificate(input: ShareInput): Promise<ShareResult> {
  const { title, text, url, file } = input
  const hasShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'

  // 1. Native share with the image attached.
  if (hasShare && canShareFile(file)) {
    try {
      await navigator.share({ title, text, ...(url ? { url } : {}), files: [file as File] })
      return { outcome: 'shared-image', message: 'Shared. The Department is, reluctantly, flattered.' }
    } catch (e) {
      if (isAbort(e)) return { outcome: 'cancelled', message: '' }
      /* NotAllowedError, DataError, …: try the link-only sheet next */
    }
  }

  // 2. Native share, link only.
  if (hasShare && url) {
    try {
      await navigator.share({ title, text, url })
      return { outcome: 'shared-link', message: 'Shared. The Department is, reluctantly, flattered.' }
    } catch (e) {
      if (isAbort(e)) return { outcome: 'cancelled', message: '' }
    }
  }

  // 3. Clipboard fallback.
  const message = url ? `${text} ${url}` : text
  if (url) {
    if (await copyText(message)) return { outcome: 'copied-text', message: 'Copied. Paste it wherever witnesses gather.' }
  } else if (file && (await copyImage(file))) {
    return { outcome: 'copied-image', message: 'Certificate image copied. Paste it wherever witnesses gather.' }
  } else if (await copyText(message)) {
    return { outcome: 'copied-text', message: 'Copied. Paste it wherever witnesses gather.' }
  }

  // 4. Nothing worked (locked-down browser): let the caller print it.
  return { outcome: 'manual', message: 'This browser would not let us copy. Select the text below.', manualText: message }
}

/** Save a Blob as a file. Revokes the object URL afterwards. */
export function downloadBlob(blob: Blob, fileName: string) {
  const href = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = href
  a.download = fileName
  a.rel = 'noopener'
  a.style.display = 'none'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(href), 30_000)
}
