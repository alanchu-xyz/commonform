# Commonform VFX (CF-02) — integration for CF-01

There are no dependencies beyond `react` and `react-dom` (18 or newer; it uses `useId`). Nothing calls an external service.

## Install
1. Copy the `commonform-vfx/` folder into the app, e.g. `src/vfx/commonform-vfx/`. The `demo/` folder is optional.
2. Import the CSS once, at the app root: `import './vfx/commonform-vfx/commonform-vfx.css';`
3. Import the components: `import { AsciiTransition, GovernmentStamp, SystemBreakdown, CertificateUnveil } from './vfx/commonform-vfx';`

The palette lives in the `:root` variables `--cf-ivory`, `--cf-paper`, `--cf-ink` and `--cf-red`. Override them there to retheme.

## Callback contract (all four effects)
- **Starting:** a run starts on the *rising edge* of `active`/`play`/`open`.
- **Callbacks fire once per run.** They are timer-backed, so they fire even when the tab is in the background, when `requestAnimationFrame` is throttled, or under reduced motion.
- **Running to the end:** once started, `AsciiTransition` and `SystemBreakdown` always finish. Setting `active=false` partway through does not cancel them. Unmounting cancels the run silently.
- **Reduced motion:** with `prefers-reduced-motion`, each effect becomes a short fade with the same callbacks.

## 1. `<AsciiTransition>` — stage change
```tsx
const [t, setT] = useState<{x:number;y:number}|null>(null);
<button onClick={e => { const r = e.currentTarget.getBoundingClientRect(); setT({ x: r.left + r.width/2, y: r.top + r.height/2 }); }}>Submit</button>
<AsciiTransition
  active={t !== null}
  origin={t}                         // optional; defaults to the screen centre
  caption="FORM CF-3 RECEIVED — PROCESSING"
  onMidpoint={() => setStage(s => s + 1)}   // screen is fully black: swap the stage HERE
  onComplete={() => setT(null)}             // overlay removed
/>
```
Props: `active`, `origin?`, `onMidpoint?`, `onComplete?`, `onPhaseChange?('consume'|'hold'|'reveal')`, `consumeMs=950`, `holdMs=360`, `revealMs=850`, `caption?`, `cellSize?`, `zIndex=9999`.
- It draws on a single canvas that is portalled to `<body>`. The overlay blocks input while it runs.
- Device pixel ratio is capped at 1.75 on phones and 2 on desktop. Only the cells inside the ring band are drawn each frame.

## 2. `<GovernmentStamp>`
```tsx
<GovernmentStamp key={attempt} play text="DENIED" subtext="Dept. of Personhood" code="No. 000417"
  tone="red" shape="rect" rotation={-6} size={240} delayMs={0}
  joltTarget={formRef} onImpact={playThunk} onComplete={next} />
```
Props: `text`, `subtext?`, `code?`, `tone='red'|'ink'`, `shape='rect'|'seal'`, `rotation?`, `size?` (px, or any CSS length), `play=true`, `delayMs=0`, `durationMs=900`, `joltTarget?`, `onImpact?`, `onComplete?`, `className?`, `style?`.
- **Timing:** impact lands at 42% of `durationMs`, about 378 ms by default. CF-01 audio should sync its thunk to `onImpact`.
- **Replaying:** change the `key`, or toggle `play` false and then true.
- **Positioning:** it is an inline-block, so position it absolutely over the form to land it on the page.
- **Blend mode:** it uses `mix-blend-mode: multiply` so it reads as ink on paper. Place it over light surfaces.
- **Jolt target:** `joltTarget` must point at an element that has no CSS `animation` of its own, because the jolt temporarily replaces it.

## 3. `<SystemBreakdown>`
```tsx
<SystemBreakdown active={broken} intensity={0.7} onComplete={() => setBroken(false)}>
  <FormStage />          {/* this content jitters and misregisters */}
</SystemBreakdown>
```
Props: `active`, `children?`, `durationMs=3400`, `intensity=0.7` (0–1), `messages?` (default: `DEFAULT_BREAKDOWN_MESSAGES`), `resolution='SYSTEM RESTORED'`, `resolutionDetail`, `onComplete?`, `className?`, `zIndex=9000`.
- **Without children:** it renders a fixed full-screen overlay (dialogs, tear strips, a progress bar running backwards) without distorting the content underneath.
- **Timing:** the failure lasts the first 76% of the run, followed by the "SYSTEM RESTORED" beat.
- **Strobe safety:** there are no full-field luminance changes. The jitter is a stepped transform, and the tint stays constant.

## 4. `<CertificateUnveil>`
```tsx
<CertificateUnveil open={showCert} holderName={player.name}
  onStampImpact={playThunk} onComplete={() => setCanContinue(true)}
  onDismiss={() => setShowCert(false)}
  actions={<button onClick={finish}>File certificate</button>} />
```
Props: `open`, `holderName`, `title?`, `department?`, `preamble?`, `body?`, `certificateNo?`, `issuedOn?`, `signatory?`, `stampText?` (`\n` = line break), `stampSubtext?`, `footnote?`, `actions?`, `modal=true`, `onStampImpact?`, `onComplete?`, `onDismiss?` (backdrop or Escape, only after completion), `className?`.
- **Sequence:** the folded paper rises → the top flap unfolds (its back reads "DO NOT FOLD") → the bottom flap unfolds → the guilloché border engraves → the type inks in → the signature writes → the seal strikes at about 3.43 s and the paper jolts → a sheen passes → `onComplete` at 4.5 s.
- **Reduced motion:** a 0.9 s fade, then `onComplete`.
- **Changing the timeline:** the constants are `T_STAMP`/`T_TOTAL` in `CertificateUnveil.tsx`, and their delays are mirrored in the `.cf-cert` section of the CSS.

## Sound sync points (for the audio track)
| Event | Hook |
|---|---|
| ASCII swallow begins / screen black / reveal begins | `onPhaseChange('consume'/'hold'/'reveal')` |
| Stamp hits the paper | `GovernmentStamp.onImpact` |
| Breakdown ends | `SystemBreakdown.onComplete` |
| Certificate seal hits | `CertificateUnveil.onStampImpact` |
