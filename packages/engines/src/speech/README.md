# engine.speech

## What it is for
Reads the text of a book aloud, sentence by sentence, with a voice of the device. It cuts each chapter into sentences, hands the next
three to the voice so that there is no gap, and goes on from chapter to chapter. It shows nothing and keeps nothing.

## Its door
`@app/engines/speech`.
- `ReadingAloud`: one book that is read aloud. `play`, `pause`, `goTo` a place, `goBy` so many sentences, `changeWay` after another voice
  or speed was chosen, `end`. `current` and `subscribe` tell the `AloudState`; `AloudOptions` is what it needs.
- `chooseVoice(language, { voices, chosenId })`, `voicesFor(language, voices)`: which voice reads a language.
- `SpokenSentence`: a sentence and where it stands. `engineSpeech`: the manifest.

## Hears and sends
Nothing. `feature.readaloud` tells the rest of the app.

## Data it owns
None.

## Switches
None: without `feature.readaloud` nobody calls it.

## How to extend it
- **Where a sentence ends** is a rule of `core.text`. What is said of it, and how long it may be, stands in `sentences.ts`.
- **A cloud voice** (wave 7) is another body of `voicePort`. This module needs no change for it.

Files: `reading-aloud.ts` the state, `sentences.ts` the cut, `choose-voice.ts` the voice.

## How to remove it
Delete this folder, its door `./speech` in `packages/engines/package.json`, its two lines in `app/src/modules.ts`, and
`feature.readaloud`. What else goes, and what stays: `docs/STACK.md`, "The removal test".
