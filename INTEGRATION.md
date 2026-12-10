# Integration points (chicken · VFX · soundtrack)

The story layer fires plain browser events and renders through three small, replaceable modules.
Nothing depends on anyone listening, and none of this touches scoring or the database.

| Area | File | How to plug in |
|---|---|---|
| **Chicken** | `src/integration/Chicken.tsx` | Replace the file. Keep the default export and `ChickenProps` (`pose`, `size`, `flip`, `className`, `style`, `label`). Poses used: `idle` `walk` `sit` `flap` `stare` (`peck` is defined, unused). Faces right by default. CSS hooks for the placeholder live at the end of `src/styles.css` (`.chk-*`); delete them if your component animates itself. |
| **VFX** | `src/integration/vfx.ts`, `VfxLayer.tsx` | Listen for `cf:vfx` on `window`, and/or draw into `<VfxLayer />` (fixed, click-through, `z-index: 50`, mounted once in `App`). |
| **Soundtrack** | `src/integration/music.ts` | Listen for `cf:scene`, `cf:stinger`, `cf:sound` on `window`. Audio is off until the user turns **Sound** on; honour `cf:sound` / `localStorage['cf-sound']`. Built-in SFX are in `src/audio.ts`. |

## Events

```ts
window.addEventListener('cf:vfx',     e => e.detail /* { name, detail } */)
window.addEventListener('cf:scene',   e => e.detail /* { scene } */)
window.addEventListener('cf:stinger', e => e.detail /* { name } */)
window.addEventListener('cf:sound',   e => e.detail /* { on } */)
```

`cf:vfx` names: `peak` `{n: 1|2|3|4}` · `chicken-enter` `{part}` · `stamp-impact` `{inside,x,y}` · `collapse` `{integrity 0-100}` · `certificate-reveal`.
`cf:scene` values: `intro` `signature` `breath` `stamp` `filing` `certificate`.
`cf:stinger` names: `peak-1` `peak-2` `peak-3` `peak-4` `chicken` `stamp`.

## The four comedic peaks (and where they live)

1. **Signature verification** — chicken walks over your signature, footprints match the "reference on file" (`SignatureStep`, `steps.tsx`)
2. **Fire drill + breathing** — chicken enters the ring after breath two and breathes along (`BreathStep`)
3. **The stamp box** — chicken takes the target; stamp it and it is authorised retroactively (`StampStep`)
4. **ASCII supervisor sign-off** — the Acting Director is revealed as Gerald (`Processing` in `result.tsx`), then countersigns the certificate

All copy (memos, Clerk Pell's lines, supervisor chain, closing lines, shoo lines) is in `src/story.ts`.
