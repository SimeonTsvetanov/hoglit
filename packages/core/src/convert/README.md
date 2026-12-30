# core.convert

## What it is for
What a book can be converted into, for which screens, and under which name. Only rules: `engine.convert` writes the files, and
`feature.converter` asks the reader.

## Its door
`@app/core/convert`.
- `TARGET_FORMATS`: every `Target` with its `TargetFormat`, in the order in which they are offered. A `PageTarget` is one with pages, and `targetsFor` lists those that a book of a `BookNature` can become. A `SoundTarget` is one for recordings (`isSoundTarget`), and `soundTargetsFor` lists those of a `SoundNature`.
- `SCREENS`, the small, the medium and the large `Screen`; `PICTURE_RULES`, the `PictureRules` of each: how large a picture may be, whether it is grey, how fine. `fitInto` makes a `Size` fit.
- `nameFile`: the name of the new file, which every system takes, from a `NamedBook`. `nameChapter`: that of one chapter, with its number in front.
- `coreConvert`: the manifest.

## Hears and sends
Nothing: the event bus does not reach this layer.

## Data it owns
None.

## Switches
None: a rule of the core is always there.

## How to extend it
**A new format** is a row in `targets.ts` and a writer in `engine.convert`: `docs/EXTENDING.md`, "A file for another reader". **Another
screen** is a word in `SCREENS` with its rules, and its words in `feature.converter`. Where the numbers come from: `docs/adr/004-how-a-book-is-converted.md`.

## How to remove it
Delete this folder and its door `./convert` in `packages/core/package.json`. What else goes, and what stays:
`docs/STACK.md`, "The removal test".
