// Composes the downloadable keepsake certificate (portrait PNG) from a CertificateModel.
import type { Certificate } from '../api'
import { buildModel } from './model'
import type { CertificateModel } from './model'
import {
  COLOR,
  FONT,
  FONT_SPECS,
  fitSize,
  frame,
  gerald,
  loadImage,
  paperBackground,
  rubberStamp,
  scrawl,
  seal,
  tracked,
  trackedWidth,
  watermark,
  wrap,
} from './draw'
import type { Ctx } from './draw'
import { hash } from '../content'

export const CERT_W = 1500
export const CERT_H = 2600

const CX = CERT_W / 2
const LEFT = 160
const RIGHT = CERT_W - 160
const COLW = RIGHT - LEFT

type Sig = CanvasImageSource | null

/** Draw the whole certificate onto a CERT_W × CERT_H context. Pure drawing: no DOM, no network. */
export function drawCertificate(ctx: Ctx, m: CertificateModel, signature: Sig = null, seedKey = m.serial + m.name) {
  const seed = hash(seedKey)
  ctx.save()
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'

  paperBackground(ctx, CERT_W, CERT_H, seed)
  watermark(ctx, CX, 1180, 560)
  frame(ctx, CERT_W, CERT_H)

  /* ── masthead ── */
  ctx.fillStyle = COLOR.ink
  ctx.font = `700 27px ${FONT.label}`
  tracked(ctx, 'DEPARTMENT OF PERSONHOOD', LEFT, 190, 6, 'left')
  ctx.font = `400 26px ${FONT.type}`
  ctx.textAlign = 'right'
  ctx.fillText(`No. ${m.serial}`, RIGHT, 190)
  ctx.textAlign = 'left'
  ctx.strokeStyle = COLOR.ink
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(LEFT, 212)
  ctx.lineTo(RIGHT, 212)
  ctx.stroke()
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(LEFT, 220)
  ctx.lineTo(RIGHT, 220)
  ctx.stroke()

  ctx.fillStyle = COLOR.red
  ctx.font = `700 29px ${FONT.label}`
  tracked(ctx, 'FORM HU-1  ·  CERTIFICATE OF', CX, 282, 9, 'center')

  /* ── title ── */
  ctx.textAlign = 'center'
  ctx.fillStyle = COLOR.red
  ctx.font = `italic 700 182px ${FONT.display}`
  ctx.fillText('Permission', CX, 440)
  ctx.fillStyle = COLOR.ink
  ctx.font = `700 182px ${FONT.display}`
  ctx.fillText('to Be Human', CX, 608)

  /* ── certification ── */
  ctx.fillStyle = COLOR.ink
  ctx.font = `400 31px ${FONT.type}`
  ctx.fillText('This is to certify that', CX, 690)

  const nameFont = (px: number) => `italic 700 ${px}px ${FONT.display}`
  const nameSize = fitSize(ctx, m.name, nameFont, COLW - 40, 150, 56)
  ctx.font = nameFont(nameSize)
  ctx.fillStyle = COLOR.blue
  ctx.fillText(m.name, CX, 816)
  ctx.strokeStyle = COLOR.ink
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(LEFT + 60, 848)
  ctx.lineTo(RIGHT - 60, 848)
  ctx.stroke()
  ctx.lineWidth = 0.8
  ctx.beginPath()
  ctx.moveTo(LEFT + 60, 855)
  ctx.lineTo(RIGHT - 60, 855)
  ctx.stroke()

  ctx.fillStyle = COLOR.ink
  ctx.font = `400 30px ${FONT.type}`
  ctx.fillText('having filed the above Application, and having been observed', CX, 912)
  ctx.fillText('doing so, is hereby recognised as', CX, 952)

  const titleFont = (px: number) => `700 ${px}px ${FONT.display}`
  const titleSize = fitSize(ctx, m.title, titleFont, COLW, 92, 52)
  ctx.font = titleFont(titleSize)
  ctx.fillText(m.title, CX, 1056)

  /* ── personalised classification ── */
  ctx.font = `700 30px ${FONT.label}`
  const desig = m.designation.toUpperCase()
  const idx = `HUMANITY INDEX  ${m.score}/100`
  const dW = trackedWidth(ctx, desig, 5) + 56
  const iW = trackedWidth(ctx, idx, 5) + 56
  const gap = 18
  const rowW = dW + gap + iW
  const rowX = CX - rowW / 2
  const rowY = 1096
  ctx.fillStyle = COLOR.ink
  ctx.fillRect(rowX, rowY, dW, 64)
  ctx.fillStyle = COLOR.paper
  tracked(ctx, desig, rowX + 28, rowY + 42, 5)
  ctx.strokeStyle = COLOR.ink
  ctx.lineWidth = 3
  ctx.strokeRect(rowX + dW + gap, rowY + 1.5, iW, 61)
  ctx.fillStyle = COLOR.ink
  tracked(ctx, idx, rowX + dW + gap + 28, rowY + 42, 5)

  ctx.textAlign = 'left'
  const lineFont = (px: number) => `italic 400 ${px}px ${FONT.display}`
  ctx.font = lineFont(fitSize(ctx, m.line, lineFont, 760, 38, 26))
  ctx.fillStyle = 'rgba(21,23,28,0.82)'
  ctx.fillText(m.line, LEFT, 1224)

  /* ── findings of the bureau ── */
  band(ctx, 'FINDINGS OF THE BUREAU', 1316)
  const rowTop = 1380
  m.findings.forEach((f, i) => {
    const y = rowTop + i * 92
    ctx.textAlign = 'left'
    ctx.fillStyle = COLOR.ink
    ctx.font = `700 27px ${FONT.label}`
    tracked(ctx, `ITEM ${f.n} · ${f.name.toUpperCase()}`, LEFT, y, 3.5)
    // bar
    const bx = 760
    const bw = 470
    ctx.fillStyle = 'rgba(21,23,28,0.12)'
    ctx.fillRect(bx, y - 20, bw, 18)
    ctx.fillStyle = f === m.strongest ? COLOR.blue : COLOR.ink
    ctx.fillRect(bx, y - 20, (bw * Math.max(0, Math.min(100, f.value))) / 100, 18)
    ctx.strokeStyle = COLOR.ink
    ctx.lineWidth = 2
    ctx.strokeRect(bx, y - 20, bw, 18)
    ctx.font = `700 46px ${FONT.display}`
    ctx.textAlign = 'right'
    ctx.fillStyle = COLOR.ink
    ctx.fillText(String(f.value), RIGHT, y + 2)
    ctx.textAlign = 'left'
    ctx.font = `400 25px ${FONT.type}`
    ctx.fillStyle = 'rgba(21,23,28,0.78)'
    const t = wrap(ctx, f.text, COLW, 1)[0]
    ctx.fillText(t, LEFT, y + 40)
  })

  /* ── standing on the register (real numbers only) ── */
  const rankTop = 1624
  ctx.strokeStyle = COLOR.ink
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(LEFT, rankTop)
  ctx.lineTo(RIGHT, rankTop)
  ctx.stroke()
  ctx.textAlign = 'center'
  ctx.fillStyle = COLOR.ink
  ctx.font = `italic 700 40px ${FONT.display}`
  const rankLines = wrap(ctx, m.rank.text, COLW - 80, 2)
  rankLines.forEach((l, i) => ctx.fillText(l, CX, rankTop + 62 + i * 52))
  const rankBottom = rankTop + 62 + (rankLines.length - 1) * 52 + 38
  ctx.beginPath()
  ctx.moveTo(LEFT, rankBottom)
  ctx.lineTo(RIGHT, rankBottom)
  ctx.stroke()

  /* ── permissions grid ── */
  ctx.textAlign = 'left'
  const cells: [string, string][] = [
    ['PERMITTED TO', m.permitted],
    ['NOT PERMITTED TO', m.forbidden],
    ['STATED MOTIVE', m.motive],
    ['CHICKEN STATUS', m.chicken],
  ]
  const gridTop = rankBottom + 56
  const cw = (COLW - 50) / 2
  cells.forEach(([label, text], i) => {
    const x = LEFT + (i % 2) * (cw + 50)
    const y = gridTop + Math.floor(i / 2) * 112
    ctx.fillStyle = COLOR.red
    ctx.font = `700 22px ${FONT.label}`
    tracked(ctx, label, x, y, 4.5)
    ctx.fillStyle = COLOR.ink
    ctx.font = `400 25px ${FONT.type}`
    wrap(ctx, text + '.', cw, 2).forEach((l, j) => ctx.fillText(l, x, y + 36 + j * 32))
  })

  /* ── authorisation ── */
  const authTop = gridTop + 236
  ctx.textAlign = 'center'
  ctx.fillStyle = 'rgba(21,23,28,0.85)'
  ctx.font = `italic 400 30px ${FONT.display}`
  wrap(
    ctx,
    'Approved under Emergency Poultry Regulation 1, the only regulation still in force, by the Department’s sole remaining signatory.',
    COLW - 60,
    2,
  ).forEach((l, i) => ctx.fillText(l, CX, authTop + i * 40))

  const rowCy = authTop + 190
  const lineY = rowCy + 62
  // applicant signature (left)
  const sx = 330
  if (signature) {
    drawContain(ctx, signature, sx - 190, lineY - 138, 380, 130)
  } else {
    ctx.fillStyle = 'rgba(21,23,28,0.55)'
    ctx.font = `italic 400 30px ${FONT.display}`
    ctx.fillText('Signature on file at Head Office', sx, lineY - 36)
  }
  ruled(ctx, sx - 200, lineY, 400)
  ctx.fillStyle = COLOR.ink
  ctx.font = `700 20px ${FONT.label}`
  tracked(ctx, 'SIGNATURE OF APPLICANT', sx, lineY + 32, 3.5, 'center')
  ctx.font = `400 24px ${FONT.type}`
  ctx.fillText(`Issued ${m.date}`, sx, lineY + 72)

  // seal (centre)
  seal(ctx, CX, rowCy + 6, 128)

  // Gerald (right)
  const gx = 1150
  gerald(ctx, gx, rowCy - 62, 76)
  scrawl(ctx, gx - 120, lineY - 54, 1.5)
  ruled(ctx, gx - 190, lineY, 380)
  ctx.fillStyle = COLOR.ink
  ctx.font = `700 20px ${FONT.label}`
  tracked(ctx, 'COUNTERSIGNED', gx, lineY + 32, 3.5, 'center')
  ctx.font = `400 22px ${FONT.type}`
  ctx.fillText('Gerald, Acting Director (Poultry)', gx, lineY + 72)

  /* ── fine print ── */
  const fpTop = lineY + 130
  ctx.strokeStyle = 'rgba(21,23,28,0.5)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(LEFT, fpTop - 28)
  ctx.lineTo(RIGHT, fpTop - 28)
  ctx.stroke()
  ctx.textAlign = 'left'
  ctx.fillStyle = 'rgba(21,23,28,0.7)'
  ctx.font = `400 21px ${FONT.label}`
  const fine = wrap(ctx, m.finePrint.join(' '), COLW, 4)
  fine.forEach((l, i) => ctx.fillText(l, LEFT, fpTop + i * 29))

  /* ── verdict stamp (drawn last, like a real one) ── */
  const stampColor = m.unfiled ? '#5b5f68' : COLOR.red
  rubberStamp(ctx, 1140, 1218, m.stamp, -0.12, stampColor, m.stamp.length > 11 ? 40 : 48, seed ^ 0x5eed)
  // keep the stamp off the very right edge for long labels
  ctx.restore()
}

function band(ctx: Ctx, text: string, y: number) {
  ctx.save()
  ctx.textAlign = 'center'
  ctx.font = `700 26px ${FONT.label}`
  const w = trackedWidth(ctx, text, 8)
  ctx.strokeStyle = COLOR.ink
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(LEFT, y - 9)
  ctx.lineTo(CX - w / 2 - 28, y - 9)
  ctx.moveTo(CX + w / 2 + 28, y - 9)
  ctx.lineTo(RIGHT, y - 9)
  ctx.stroke()
  ctx.fillStyle = COLOR.ink
  tracked(ctx, text, CX, y, 8, 'center')
  ctx.restore()
}

function ruled(ctx: Ctx, x: number, y: number, w: number) {
  ctx.save()
  ctx.strokeStyle = COLOR.ink
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x + w, y)
  ctx.stroke()
  ctx.restore()
}

function drawContain(ctx: Ctx, img: CanvasImageSource, x: number, y: number, w: number, h: number) {
  const iw = (img as HTMLImageElement).naturalWidth || (img as HTMLCanvasElement).width
  const ih = (img as HTMLImageElement).naturalHeight || (img as HTMLCanvasElement).height
  if (!iw || !ih) return
  const s = Math.min(w / iw, h / ih)
  ctx.save()
  // multiply so a white-backed signature bitmap blends into the paper
  ctx.globalCompositeOperation = 'multiply'
  ctx.drawImage(img, x + (w - iw * s) / 2, y + (h - ih * s) / 2, iw * s, ih * s)
  ctx.restore()
}

/* ─────────────── browser wrapper ─────────────── */

/** Make sure the three bundled families are actually loaded before painting (canvas will not wait). */
export async function ensureFonts(sampleText = '') {
  if (typeof document === 'undefined' || !document.fonts) return
  const text = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .,;:·’“”—-/*' + sampleText
  await Promise.all(FONT_SPECS.map((s) => document.fonts.load(s, text).catch(() => [])))
}

function toBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('The press jammed: could not encode the PNG.'))), 'image/png')
  })
}

export interface RenderedCertificate {
  blob: Blob
  fileName: string
  width: number
  height: number
  alt: string
}

/**
 * Render the keepsake PNG for a certificate. `signatureDataUrl` is the applicant's signature bitmap that the
 * app already holds right after filing (shared links do not have it, and show "Signature on file").
 */
export async function renderCertificate(cert: Certificate, signatureDataUrl: string | null = null): Promise<RenderedCertificate> {
  const m = buildModel(cert)
  await ensureFonts(m.name + m.title)
  const sig = signatureDataUrl ? await loadImage(signatureDataUrl) : null
  const canvas = document.createElement('canvas')
  canvas.width = CERT_W
  canvas.height = CERT_H
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('This browser cannot paint the certificate.')
  drawCertificate(ctx, m, sig)
  const blob = await toBlob(canvas)
  return {
    blob,
    fileName: m.fileName,
    width: CERT_W,
    height: CERT_H,
    alt: `Certificate of Permission to Be Human for ${m.name}: ${m.title}, ${m.designation}, Humanity Index ${m.score} out of 100${m.unfiled ? ' (unfiled copy)' : `, number ${m.serial}`}. Countersigned by Gerald, Acting Director (Poultry).`,
  }
}
