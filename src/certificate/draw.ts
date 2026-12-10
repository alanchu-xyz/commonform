// Canvas drawing primitives for the keepsake certificate and the Open Graph card.
// Zero dependencies: plain Canvas 2D, so it runs in every browser and in headless tooling alike.
// The seal, the guilloche, the portrait of Gerald and the stamps are all drawn here, in code.

export type Ctx = CanvasRenderingContext2D

export const COLOR = {
  paper: '#f4eedb',
  paper2: '#ebe3c6',
  ink: '#15171c',
  blue: '#1f3fb0',
  red: '#bf2a24',
  goldLight: '#ecd48e',
  gold: '#b88f2c',
  goldDark: '#7a5a13',
}

export const FONT = {
  display: '"Bodoni Moda Variable", "Bodoni 72", Didot, Georgia, serif',
  label: '"Archivo Narrow", "Arial Narrow", "Helvetica Neue", Arial, sans-serif',
  type: '"Special Elite", "Courier New", Courier, monospace',
}

/** Every font spec the renderer uses, so callers can make sure they are loaded first. */
export const FONT_SPECS = [
  `400 100px ${FONT.display}`,
  `700 100px ${FONT.display}`,
  `italic 400 100px ${FONT.display}`,
  `italic 700 100px ${FONT.display}`,
  `400 20px ${FONT.label}`,
  `600 20px ${FONT.label}`,
  `700 20px ${FONT.label}`,
  `400 20px ${FONT.type}`,
]

/* ─────────────── small helpers ─────────────── */

export function rng(seed: number) {
  let a = seed >>> 0 || 1
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export type Align = 'left' | 'center' | 'right'

/** Letter-spaced text (done by hand: ctx.letterSpacing is not available everywhere). */
export function tracked(ctx: Ctx, text: string, x: number, y: number, track: number, align: Align = 'left') {
  const chars = [...text]
  const widths = chars.map((c) => ctx.measureText(c).width)
  const total = widths.reduce((a, b) => a + b, 0) + track * (chars.length - 1)
  let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x
  const prev = ctx.textAlign
  ctx.textAlign = 'left'
  chars.forEach((c, i) => {
    ctx.fillText(c, cx, y)
    cx += widths[i] + track
  })
  ctx.textAlign = prev
  return total
}

export function trackedWidth(ctx: Ctx, text: string, track: number) {
  const chars = [...text]
  return chars.reduce((a, c) => a + ctx.measureText(c).width, 0) + track * (chars.length - 1)
}

/** Largest font size (descending from `start`) at which `text` fits in `maxW`. */
export function fitSize(ctx: Ctx, text: string, font: (px: number) => string, maxW: number, start: number, min: number) {
  let px = start
  for (; px > min; px -= 2) {
    ctx.font = font(px)
    if (ctx.measureText(text).width <= maxW) return px
  }
  return min
}

export function wrap(ctx: Ctx, text: string, maxW: number, maxLines = 99): string[] {
  const words = text.split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let cur = ''
  for (const w of words) {
    const next = cur ? cur + ' ' + w : w
    if (cur && ctx.measureText(next).width > maxW) {
      lines.push(cur)
      cur = w
    } else cur = next
  }
  if (cur) lines.push(cur)
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines)
    let last = kept[maxLines - 1]
    while (last.length > 1 && ctx.measureText(last + '…').width > maxW) last = last.slice(0, -1)
    kept[maxLines - 1] = last.replace(/[ ,;.]+$/, '') + '…'
    return kept
  }
  return lines
}

export function goldGradient(ctx: Ctx, x0: number, y0: number, x1: number, y1: number) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1)
  g.addColorStop(0, COLOR.goldLight)
  g.addColorStop(0.35, COLOR.gold)
  g.addColorStop(0.6, '#e2c46f')
  g.addColorStop(1, COLOR.goldDark)
  return g
}

/* ─────────────── paper and guilloche ─────────────── */

export function paperBackground(ctx: Ctx, W: number, H: number, seed: number) {
  const g = ctx.createRadialGradient(W / 2, H * 0.42, W * 0.1, W / 2, H / 2, Math.hypot(W, H) * 0.62)
  g.addColorStop(0, '#f8f3e2')
  g.addColorStop(0.7, COLOR.paper)
  g.addColorStop(1, '#e4dab8')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
  const r = rng(seed)
  ctx.save()
  ctx.lineCap = 'round'
  for (let i = 0; i < Math.round((W * H) / 2600); i++) {
    const x = r() * W
    const y = r() * H
    const len = 4 + r() * 14
    const a = r() * Math.PI
    ctx.strokeStyle = r() > 0.5 ? 'rgba(120,96,40,0.06)' : 'rgba(255,255,255,0.35)'
    ctx.lineWidth = 0.6 + r() * 0.8
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len)
    ctx.stroke()
  }
  ctx.restore()
}

/** Hypotrochoid rosette: the classic banknote / certificate engine-turned pattern. */
export function rosette(ctx: Ctx, cx: number, cy: number, R: number, r: number, d: number, steps = 1800) {
  const k = (R - r) / r
  const turns = r / gcd(Math.round(R), Math.round(r))
  const scale = R / (R - r + d)
  ctx.beginPath()
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2 * turns
    const x = (R - r) * Math.cos(t) + d * Math.cos(k * t)
    const y = (R - r) * Math.sin(t) - d * Math.sin(k * t)
    if (i === 0) ctx.moveTo(cx + x * scale, cy + y * scale)
    else ctx.lineTo(cx + x * scale, cy + y * scale)
  }
  ctx.stroke()
}
function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : a
}

export function watermark(ctx: Ctx, cx: number, cy: number, R: number) {
  ctx.save()
  ctx.lineWidth = 1.1
  ctx.strokeStyle = 'rgba(31,63,176,0.07)'
  rosette(ctx, cx, cy, R, R * 0.3, R * 0.62, 2600)
  ctx.strokeStyle = 'rgba(191,42,36,0.05)'
  rosette(ctx, cx, cy, R * 0.82, R * 0.21, R * 0.4, 2600)
  ctx.strokeStyle = 'rgba(31,63,176,0.06)'
  ctx.beginPath()
  ctx.arc(cx, cy, R * 1.02, 0, Math.PI * 2)
  ctx.arc(cx, cy, R * 0.98, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()
}

/** Engraved frame: heavy rule, hairline, two interlaced guilloche strands per side, gilt corners. */
export function frame(ctx: Ctx, W: number, H: number) {
  const o = 36
  const i = 56
  const bandIn = 74
  const bandOut = 118
  ctx.save()
  ctx.strokeStyle = COLOR.ink
  ctx.lineWidth = 6
  ctx.strokeRect(o, o, W - 2 * o, H - 2 * o)
  ctx.lineWidth = 1.5
  ctx.strokeRect(i, i, W - 2 * i, H - 2 * i)
  ctx.lineWidth = 1.5
  ctx.strokeRect(bandOut, bandOut, W - 2 * bandOut, H - 2 * bandOut)
  ctx.strokeRect(bandIn, bandIn, W - 2 * bandIn, H - 2 * bandIn)

  const mid = (bandIn + bandOut) / 2
  const amp = 16
  const wl = 62
  const strand = (color: string, phase: number, horizontal: boolean, at: number, from: number, to: number) => {
    ctx.strokeStyle = color
    ctx.lineWidth = 1.5
    ctx.beginPath()
    for (let p = from; p <= to; p += 2) {
      const off = amp * Math.sin(((p - from) / wl) * Math.PI * 2 + phase)
      const x = horizontal ? p : at + off
      const y = horizontal ? at + off : p
      if (p === from) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
  }
  const sides: [boolean, number, number, number][] = [
    [true, mid, bandOut, W - bandOut],
    [true, H - mid, bandOut, W - bandOut],
    [false, mid, bandOut, H - bandOut],
    [false, W - mid, bandOut, H - bandOut],
  ]
  for (const [h, at, a, b] of sides) {
    strand('rgba(31,63,176,0.62)', 0, h, at, a, b)
    strand('rgba(31,63,176,0.62)', Math.PI, h, at, a, b)
    strand('rgba(191,42,36,0.5)', Math.PI / 2, h, at, a, b)
  }
  // corner rosettes in gilt
  for (const [cx, cy] of [
    [mid, mid],
    [W - mid, mid],
    [mid, H - mid],
    [W - mid, H - mid],
  ]) {
    ctx.fillStyle = COLOR.paper
    ctx.fillRect(cx - 22, cy - 22, 44, 44)
    ctx.strokeStyle = COLOR.ink
    ctx.lineWidth = 1.5
    ctx.strokeRect(cx - 22, cy - 22, 44, 44)
    ctx.strokeStyle = COLOR.goldDark
    ctx.lineWidth = 1.2
    rosette(ctx, cx, cy, 17, 5, 8, 360)
    ctx.beginPath()
    ctx.arc(cx, cy, 3, 0, Math.PI * 2)
    ctx.fillStyle = goldGradient(ctx, cx - 4, cy - 4, cx + 4, cy + 4)
    ctx.fill()
  }
  ctx.restore()
}

/* ─────────────── the seal ─────────────── */

function arcText(ctx: Ctx, text: string, cx: number, cy: number, radius: number, centre: number, track: number, bottom: boolean) {
  const chars = [...text]
  const widths = chars.map((c) => ctx.measureText(c).width)
  const total = widths.reduce((a, b) => a + b, 0) + track * (chars.length - 1)
  let run = -total / 2
  chars.forEach((c, i) => {
    const mid = run + widths[i] / 2
    run += widths[i] + track
    const a = bottom ? centre - mid / radius : centre + mid / radius
    ctx.save()
    ctx.translate(cx + radius * Math.sin(a), cy - radius * Math.cos(a))
    ctx.rotate(bottom ? a + Math.PI : a)
    ctx.fillText(c, -widths[i] / 2, 0)
    ctx.restore()
  })
}

/** Original seal of the Department of Personhood: a gilt scalloped rosette around a person-in-a-tick. */
export function seal(ctx: Ctx, cx: number, cy: number, R: number, tilt = -0.09) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(tilt)

  // soft contact shadow so it sits on the paper
  ctx.save()
  ctx.shadowColor = 'rgba(70,48,0,0.38)'
  ctx.shadowBlur = R * 0.12
  ctx.shadowOffsetY = R * 0.04
  ctx.beginPath()
  const bumps = 56
  for (let i = 0; i <= bumps * 2; i++) {
    const a = (i / (bumps * 2)) * Math.PI * 2
    const rad = R * (i % 2 === 0 ? 1 : 0.955)
    const x = Math.cos(a) * rad
    const y = Math.sin(a) * rad
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
  ctx.fillStyle = goldGradient(ctx, -R, -R, R, R)
  ctx.fill()
  ctx.restore()

  ctx.strokeStyle = COLOR.goldDark
  ctx.lineWidth = Math.max(1, R * 0.014)
  const ring = (rad: number, w = 1) => {
    ctx.lineWidth = Math.max(1, R * 0.012 * w)
    ctx.beginPath()
    ctx.arc(0, 0, rad, 0, Math.PI * 2)
    ctx.stroke()
  }
  ring(R * 0.9, 1.4)
  ring(R * 0.885)
  ring(R * 0.6, 1.4)
  ring(R * 0.585)

  // inscription ring
  ctx.fillStyle = COLOR.goldDark
  const fs = R * 0.115
  ctx.font = `700 ${fs}px ${FONT.label}`
  ctx.textBaseline = 'alphabetic'
  arcText(ctx, 'DEPARTMENT OF PERSONHOOD', 0, 0, R * 0.7, 0, fs * 0.2, false)
  arcText(ctx, 'ORDINARY EXISTENCE', 0, 0, R * 0.7 + fs * 0.7, Math.PI, fs * 0.2, true)
  // separators
  for (const a of [Math.PI / 2, -Math.PI / 2]) {
    ctx.save()
    ctx.rotate(a)
    ctx.translate(0, -R * 0.74)
    star(ctx, 0, 0, R * 0.05, 5)
    ctx.restore()
  }

  // engine-turned field
  ctx.save()
  ctx.beginPath()
  ctx.arc(0, 0, R * 0.575, 0, Math.PI * 2)
  ctx.clip()
  ctx.strokeStyle = 'rgba(122,90,19,0.55)'
  ctx.lineWidth = Math.max(0.6, R * 0.006)
  rosette(ctx, 0, 0, R * 0.58, R * 0.2, R * 0.28, 1500)
  ctx.restore()

  // centre medallion
  ctx.beginPath()
  ctx.arc(0, 0, R * 0.36, 0, Math.PI * 2)
  ctx.fillStyle = '#f1e2ae'
  ctx.fill()
  ctx.strokeStyle = COLOR.goldDark
  ctx.lineWidth = Math.max(1.2, R * 0.016)
  ctx.stroke()

  // emblem: a person (head + shoulders) ticked off
  ctx.fillStyle = COLOR.ink
  ctx.beginPath()
  ctx.arc(0, -R * 0.12, R * 0.082, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(-R * 0.18, R * 0.2)
  ctx.bezierCurveTo(-R * 0.18, -R * 0.0, -R * 0.09, -R * 0.015, 0, -R * 0.015)
  ctx.bezierCurveTo(R * 0.09, -R * 0.015, R * 0.18, -R * 0.0, R * 0.18, R * 0.2)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = COLOR.red
  ctx.lineWidth = Math.max(2, R * 0.04)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(-R * 0.09, R * 0.1)
  ctx.lineTo(-R * 0.02, R * 0.17)
  ctx.lineTo(R * 0.12, -R * 0.0)
  ctx.stroke()

  // highlight edge for a pressed-metal feel
  ctx.strokeStyle = 'rgba(255,248,214,0.6)'
  ctx.lineWidth = Math.max(1, R * 0.01)
  ctx.beginPath()
  ctx.arc(0, 0, R * 0.985, Math.PI * 1.05, Math.PI * 1.6)
  ctx.stroke()
  ctx.restore()
}

function star(ctx: Ctx, x: number, y: number, r: number, n: number) {
  ctx.beginPath()
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2
    const rad = i % 2 ? r * 0.45 : r
    ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad)
  }
  ctx.closePath()
  ctx.fill()
}

/* ─────────────── Gerald, Acting Director (Poultry) ─────────────── */

/** Official portrait: a stern chicken in a suit, red tie and spectacles, in a gilt medallion. */
export function gerald(ctx: Ctx, cx: number, cy: number, R: number) {
  ctx.save()
  ctx.translate(cx, cy)
  const s = R / 50 // drawing units are a 100×100 box
  ctx.scale(s, s)
  ctx.translate(-50, -50)

  ctx.save()
  ctx.shadowColor = 'rgba(60,40,0,0.3)'
  ctx.shadowBlur = 8
  ctx.shadowOffsetY = 2
  ctx.beginPath()
  ctx.arc(50, 50, 49, 0, Math.PI * 2)
  ctx.fillStyle = goldGradient(ctx, 0, 0, 100, 100)
  ctx.fill()
  ctx.restore()
  ctx.beginPath()
  ctx.arc(50, 50, 45, 0, Math.PI * 2)
  ctx.fillStyle = '#dfe6f1'
  ctx.fill()
  ctx.strokeStyle = COLOR.goldDark
  ctx.lineWidth = 0.8
  ctx.stroke()

  ctx.save()
  ctx.beginPath()
  ctx.arc(50, 50, 45, 0, Math.PI * 2)
  ctx.clip()
  // backdrop: studio-portrait vignette
  const g = ctx.createRadialGradient(50, 38, 4, 50, 50, 52)
  g.addColorStop(0, '#f2f5fa')
  g.addColorStop(1, '#b9c5d9')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 100, 100)

  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.strokeStyle = COLOR.ink
  ctx.lineWidth = 2

  // suit + shirt + tie
  ctx.fillStyle = COLOR.ink
  ctx.fill(new Path2D('M8 104 C 10 80, 30 71, 50 71 C 70 71, 90 80, 92 104 Z'))
  ctx.fillStyle = '#fffdf5'
  ctx.fill(new Path2D('M40 71.5 L50 91 L60 71.5 Z'))
  ctx.stroke(new Path2D('M40 71.5 L50 91 L60 71.5'))
  ctx.fillStyle = COLOR.red
  ctx.fill(new Path2D('M47 74 L53 74 L54.5 90 L50 96 L45.5 90 Z'))
  // lapel badge
  ctx.beginPath()
  ctx.arc(72, 84, 3.4, 0, Math.PI * 2)
  ctx.fillStyle = goldGradient(ctx, 68, 80, 76, 88)
  ctx.fill()
  ctx.lineWidth = 0.9
  ctx.stroke()
  ctx.lineWidth = 2

  // neck feathers + head
  ctx.fillStyle = '#fffdf5'
  ctx.fill(new Path2D('M38 74 C 36 62, 40 56, 46 54 L 62 54 C 64 60, 64 68, 62 74 Z'))
  ctx.stroke(new Path2D('M38 74 C 36 62, 40 56, 46 54 M62 54 C 64 60, 64 68, 62 74'))
  ctx.fillStyle = '#fffdf5'
  const head = new Path2D('M36 42 C 34 26, 44 17, 54 18 C 64 19, 70 28, 68 40 C 67 50, 58 58, 49 57 C 41 56, 36.5 50, 36 42 Z')
  ctx.fill(head)
  ctx.stroke(head)
  // comb
  ctx.fillStyle = COLOR.red
  const comb = new Path2D('M42 24 C 38 12, 47 9, 49 17 C 50 7, 59 6, 58 16 C 63 10, 70 15, 64 25 C 58 22, 48 22, 42 24 Z')
  ctx.fill(comb)
  ctx.stroke(comb)
  // beak (facing left, towards the countersignature)
  ctx.fillStyle = '#e3a824'
  const beak = new Path2D('M37 40 L22 45 L37 50 Z')
  ctx.fill(beak)
  ctx.stroke(beak)
  // wattle
  ctx.fillStyle = COLOR.red
  const wattle = new Path2D('M38 51 C 33 62, 44 65, 45 54 Z')
  ctx.fill(wattle)
  ctx.stroke(wattle)
  // stern brow, eye, spectacles
  ctx.lineWidth = 2.6
  ctx.beginPath()
  ctx.moveTo(52, 31)
  ctx.lineTo(41, 36)
  ctx.stroke()
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.arc(46, 42, 6.6, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(52.5, 41)
  ctx.lineTo(66, 38)
  ctx.stroke()
  ctx.fillStyle = COLOR.ink
  ctx.beginPath()
  ctx.arc(45.5, 42, 2.4, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  ctx.arc(46.3, 41.2, 0.8, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // medallion rim
  ctx.beginPath()
  ctx.arc(50, 50, 45, 0, Math.PI * 2)
  ctx.strokeStyle = COLOR.goldDark
  ctx.lineWidth = 1.2
  ctx.stroke()
  ctx.restore()
}

/** The countersignature: identical strokes to the scrawl on the on-screen certificate. */
export const GERALD_SCRAWL =
  'M6 30 L16 8 L22 30 L32 10 M40 30 C 40 12, 56 12, 54 28 C 54 36, 44 36, 46 28 M66 8 L66 32 M66 20 C 76 12, 84 14, 82 24 M92 32 L104 8 L112 32 M100 22 H108 M124 30 C 130 8, 150 14, 138 22 C 150 28, 136 38, 126 32'

export function scrawl(ctx: Ctx, x: number, y: number, scale: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  ctx.strokeStyle = COLOR.blue
  ctx.lineWidth = 2.4
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.stroke(new Path2D(GERALD_SCRAWL))
  ctx.restore()
}

/* ─────────────── rubber stamp ─────────────── */

export function rubberStamp(ctx: Ctx, cx: number, cy: number, text: string, rot: number, color: string, px: number, seed: number) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(rot)
  ctx.globalCompositeOperation = 'multiply'
  ctx.fillStyle = color
  ctx.strokeStyle = color
  ctx.font = `700 ${px}px ${FONT.label}`
  ctx.textBaseline = 'alphabetic'
  const track = px * 0.12
  const tw = trackedWidth(ctx, text, track)
  const w = tw + px * 1.1
  const h = px * 1.75
  ctx.globalAlpha = 0.92
  ctx.lineWidth = px * 0.1
  ctx.strokeRect(-w / 2, -h / 2, w, h)
  ctx.lineWidth = px * 0.035
  ctx.strokeRect(-w / 2 + px * 0.2, -h / 2 + px * 0.2, w - px * 0.4, h - px * 0.4)
  tracked(ctx, text, 0, px * 0.34, track, 'center')
  // worn ink: specks of paper showing through
  ctx.globalCompositeOperation = 'source-over'
  const r = rng(seed)
  ctx.fillStyle = 'rgba(246,240,222,0.8)'
  for (let i = 0; i < 230; i++) {
    const x = (r() - 0.5) * (w + 8)
    const y = (r() - 0.5) * (h + 8)
    const s = 0.8 + r() * 2.8
    ctx.fillRect(x, y, s, s * (0.5 + r()))
  }
  ctx.restore()
}

export function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}
