# core.locator

## What it is for
Writes down where a reader is, finds that letter again in the text of the chapter, whatever the font, screen or engine, and
puts places in order. Which letter is worth keeping it leaves to `engine.pages`: usually the beginning of a sentence.
From wave 6 on it also maps text to audio.

## Its door
`@app/core/locator`, which is `index.ts`. `coreLocator`: the manifest.
- `writeLocator`: from the text of a chapter and an offset in it to a `Locator` (the type is in `core.contracts`).
- `findPlace`: back to an offset, a `FoundPlace`. Its `WordsFound` says how exact it is: `same`, `moved`, `changed`, `gone`.
- `placeOfEntry`: from an entry of the contents to a `Locator`, without the text.
- `comparePlaces`: the order in which two places are read, for `sort`.
- `PLACE`, `Place`: the kind of record for the last place in an edition.

Both functions take the whole chapter of the file, with or without soft hyphens; an offset is one in the text they were given.

## Hears and sends
Nothing: the event bus does not reach this layer.

## Data it owns
The kind `place`, whose storage step is released
([every field and why](../../../../docs/adr/001-what-a-reader-keeps.md)).

## Switches
None: a rule of the core is always there.

## How to extend it
- **More or fewer words around a place:** `KEPT_BEFORE` and `KEPT_AFTER`, up to 200 each, without a storage step.
- **A new counting rule** needs nothing here: the words correct an old count. Only `comparePlaces` then sorts old and new nearly right.
- **How it searches:** the whole words nearest to the count, else the spot most like them (`find-changed-words.ts`), else the
  share. In five sample texts with 1 % of the words changed it finds the letter, or, where the word at the place is itself a
  new one, a letter of that word. Less sure: the last two words of a chapter; rows of stars, which look alike; a refrain
  whose words here have changed, because another copy that is still whole wins, however far it is.
- **How fast:** 480,000 characters, Node 22, 2026-12-23: writing 0.1 ms, finding 1 ms, with changed words 4 ms, up to 20 ms
  the first time. Soft hyphens add 3 ms. No phone has measured it.

## How to remove it
It cannot be removed: every page engine, the reader and the statistics keep places. Its storage step stays for ever.
