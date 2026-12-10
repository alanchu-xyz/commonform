// VFX INTEGRATION POINT.
// The app fires named events; it never depends on anyone listening.
// To add effects: listen on window for "cf:vfx", and/or render into <VfxLayer />.
//   window.addEventListener('cf:vfx', (e) => { const { name, detail } = (e as CustomEvent).detail })
export type VfxName =
  | 'stamp-impact' // detail: { inside: boolean, x: number, y: number } (arena-local px)
  | 'chicken-enter' // detail: { part: 'B' | 'C' | 'D' | 'E' }
  | 'peak' // detail: { n: 1 | 2 | 3 | 4 }  the four comedic peaks
  | 'collapse' // detail: { integrity: number }  0..100, drops as the Department falls apart
  | 'certificate-reveal'

export function vfx(name: VfxName, detail: Record<string, unknown> = {}) {
  window.dispatchEvent(new CustomEvent('cf:vfx', { detail: { name, detail } }))
}
