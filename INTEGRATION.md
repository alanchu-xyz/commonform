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

## Status (M3): integrated
- **Audio:** `src/vendor/commonform-audio.ts` (original procedural engine) behind the adapter `src/audio.ts`. Muted until the Sound button is clicked (`enable()` runs inside the click). Soundtrack chaos = `1 - integrity/100`, so it escalates 0 → .28 → .59 → .91 → 1 across the five stages. Chicken voice = slide-whistle `reject('squeak')`; stamp thud fires on `GovernmentStamp.onImpact`; ASCII transition sounds follow `onPhaseChange`; seal strike triggers the fanfare.
- **VFX:** `src/vfx/commonform-vfx/` — `GovernmentStamp` (Part D imprint, jolts the arena), `SystemBreakdown` (opens the filing screen), `AsciiTransition` (filing → certificate), `CertificateUnveil` (countersigned by Gerald), then the real certificate.
- Bonus mini-games from `COMMONFORM-PARALLEL/bonus` are **not** integrated (worker unfinished at time of integration).

## Status (M4): consolidated presentation package integrated
- `src/intro` (cinematic opening, plays once per tab session, skippable by tap/key, skipped for `?c=` links), `src/certificate` (PNG keepsake export, native share with link/clipboard fallbacks), `src/polish` (visual refinement), `src/presentation` (IntroGate + token mapping).
- Social preview: `public/og-certificate.png` (index.html points to it).
- Bonus mini-games: not integrated (unfinished at release time).

## Status (M5): final competition build
- `src/integration/SurpriseGags.tsx|css`: three one-time-per-session gags (running chicken + Notice 14-B, stapler "emergency", Gerald post-credits), triggered by existing `cf:vfx` / `cf:scene` events; click-through, below `VfxLayer`, plain fade under reduced motion.
- `src/minigames/` (from `bonus`, tests excluded): the **Emergency Poultry Incident**, offered as an optional, lazy-loaded dialog on the certificate page (`PoultryModal.tsx`); Decline is always visible, Esc closes. The other two games (Emotional Baggage, Form Out Of Control) are not wired in.
- `mastering/patch/{a,b}` were byte-identical to the current source (nothing to apply); `final/` was empty.
