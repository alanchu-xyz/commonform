/**
 * CF-08 polish — optional runtime enhancement (≈1 KB, no deps).
 * Paper sheen that follows a fine pointer across the sheet (drives --pl-x/--pl-y,
 * read by commonform-polish.css). No-op on touch, reduced motion, or when .sheet is absent.
 * Returns a cleanup function.
 */
export function installPolish(root: Document = document): () => void {
  const fine = matchMedia('(hover: hover) and (pointer: fine)')
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  if (!fine.matches || calm.matches) return () => {}
  let raf = 0
  let x = 0
  let y = 0
  const paint = () => {
    raf = 0
    const sheet = root.querySelector<HTMLElement>('.sheet')
    if (!sheet) return
    const r = sheet.getBoundingClientRect()
    sheet.style.setProperty('--pl-x', `${(((x - r.left) / r.width) * 100).toFixed(1)}%`)
    sheet.style.setProperty('--pl-y', `${(((y - r.top) / r.height) * 100).toFixed(1)}%`)
  }
  const move = (e: PointerEvent) => {
    x = e.clientX
    y = e.clientY
    if (!raf) raf = requestAnimationFrame(paint)
  }
  root.addEventListener('pointermove', move, { passive: true })
  return () => {
    root.removeEventListener('pointermove', move)
    cancelAnimationFrame(raf)
  }
}
