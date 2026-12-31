# engine.narrator

## What it is for
Six Bulgarian voices of our own, three women and three men, which speak on the device and send nothing to anyone. The files are
fetched once, when a reader wants them. English is left to the voices of the device: what reads it well here has a licence we refuse.

## Its door
`@app/engines/narrator`.
- `createNarratorVoice(NarratorTools)`: the body of `voicePort` that speaks with them; `NARRATOR_VOICES`: their names.
- `openNarrator(VoiceFiles)`: a `Narrator` in a worker, `read` a text into parts, `speak` one part, `close`.
- `createClipPlayer`: the `ClipPlayer` that plays the parts and tells `ClipHears`. `guessPace()`: how fast this device would be.
- `VOICE_PACK`: the five files (`VoiceFileName`) with size and fingerprint, `RUNTIME_VERSION` the program among them. `engineNarrator`: the manifest.
- `./narrator/lists`, for the script that makes the files: `LIST_NAMES`, `LIST_BREAK`, `readLists` and `Lists`.

## Hears and sends
Nothing. What the voice does comes back through `VoiceHears`.

## Data it owns
None. The files lie where `platform.voice` keeps them.

## Switches
None: without the files there are no such voices.

## How to extend it
- **A word that is said wrong:** the way of a sentence is `text/write-out.ts` (numbers, dates, short forms), `text/items.ts` (words),
  `text/stress-rules.ts` and `text/stress-model.ts` (stresses), `text/sounds.ts` (sounds). Add the sentence to `text/read-text.test.ts` first.
- **A newer model:** `scripts/voices/sources.ts` names it; `pnpm voices:write` makes the files and writes `pack.ts`.

Files: `worker/` runs the networks with ONNX Runtime Web, `sound/` is the arithmetic around them, `narrator-voice.ts` makes a sentence
while the one before it is heard. Whose work it is: `licence.txt` and `docs/STACK.md`, "Our own voices".

## How to remove it
Delete this folder, its two doors `./narrator` in `packages/engines/package.json`, its two lines in `app/src/modules.ts`,
`app/src/own-voices.ts` with its use in both roots, `scripts/voices`, `app/public/voices` and `app/build/voice-runtime.ts`.
