// VFX INTEGRATION POINT: a full-viewport, click-through mount for effects (canvas, particles, etc).
// Mounted once in App. Replace the body freely; keep pointer-events: none so play is never blocked.
export default function VfxLayer() {
  return <div id="cf-vfx" aria-hidden="true" style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 50 }} />
}
