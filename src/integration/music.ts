// SOUNDTRACK INTEGRATION POINT.
// The app announces the current scene and one-shot stingers. Wire your player to these events:
//   window.addEventListener('cf:scene',   (e) => (e as CustomEvent).detail.scene)
//   window.addEventListener('cf:stinger', (e) => (e as CustomEvent).detail.name)
//   window.addEventListener('cf:sound',   (e) => (e as CustomEvent).detail.on)   // user's Sound toggle
// Audio stays OFF until the user turns Sound on (see audio.ts); respect that flag.
export type Scene = 'intro' | 'signature' | 'breath' | 'stamp' | 'filing' | 'certificate'
export type Stinger = 'peak-1' | 'peak-2' | 'peak-3' | 'peak-4' | 'chicken' | 'stamp'

const emit = (type: string, detail: object) => window.dispatchEvent(new CustomEvent(type, { detail }))
export const music = {
  scene: (scene: Scene) => emit('cf:scene', { scene }),
  stinger: (name: Stinger) => emit('cf:stinger', { name }),
}
