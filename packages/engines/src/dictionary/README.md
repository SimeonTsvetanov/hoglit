# engine.dictionary

## What it is for
Reads dictionaries in the forms StarDict and dictd, also out of a ZIP, and looks words up in them without a connection. It turns their
texts into plain lines, so nothing of their markup reaches the page. Which forms of a word are tried is the work of `core.lookup`.

## Its door
`@app/engines/dictionary`.
- `loadDictionaryReader()`: loads all that reads (`DictionaryReader`), because nobody needs it before the first word:
  - `readDictionaries(files)`: every dictionary in the `NamedFile`s of a reader, each as one `NewDictionary` to keep;
  - `openDictionary(file, about)`: an `OpenDictionary`; `find(forms)` returns each `Meaning` as `Line`s of `LinePart`s.
- `DictionaryFile`: what has to be known of a kept file to open it. `engineDictionary`: the manifest.

## Hears and sends
Nothing.

## Data it owns
None. `feature.lookup` keeps the file, and a `dictionary` record beside it.

## Switches
None: without `feature.lookup` nobody calls it.

## How to extend it
**One more form of dictionary** is a file beside `stardict.ts` that fills the socket `DictionaryFormat` (`format.ts`), and its place in
the list of `add-dictionary.ts`. What is kept is always the same: the list of the words, written by `index-file.ts`, and then the
texts as they came. So `open-dictionary.ts` needs to know nothing of the new form, but for how its texts are marked up
(`read-meaning.ts`).

**How fast.** A word is found by halving the list, and only its piece of the texts is unpacked (`dictzip.ts`).

## How to remove it
Delete this folder, its door `./dictionary` in `packages/engines/package.json`, its two lines in `app/src/modules.ts`, and
`feature.lookup`. What else goes, and what stays: `docs/STACK.md`, "The removal test".
