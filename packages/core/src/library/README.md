# core.library

## What it is for
The books: their records, titles that can be shown, the order of the shelf and the search in it. It does not know when a
book was read or where its bytes lie, and it never guesses what a name means.

## Its door
`@app/core/library`, which is `index.ts`. `coreLibrary`: the manifest.
- `describeBook`: from what an opened book says about itself (`SelfDescription`) to a `BookDescription`, fit to be stored.
- `shelfByTitle`, `shelfByLastUse`: the books on the shelf in order. `createShelfSearch`: a `ShelfSearch` in them. All three
  leave out what was taken off the shelf, so they take the list of the storage as it is. `shelfOf`: on which of the shelves a book stands (`ShelfName`). `inOrderOfWishes`, `moveWish`, `placeAtEnd`: the order of the wishes. `pickBooks`: which books (`OfferedBook`) suit a `ReadingTime`, one of `READING_TIMES`. Of the shelves of the reader: `withBook`, `withoutBook`, `newestShelfFirst`, `findShelfNamed`.
- `settleSettings`, `changeSettings`: how the pages look, from what the reader has chosen (the record `READER_SETTINGS_ID`) and
  what one book remembers for itself (`settingsOfOneBook`).
- `contrastOf`, `nearestReadable`, `makeReadable`: whether a colour reads on another (`LEAST_CONTRAST`); `toneOf`, `colourOf`, `readHex`, `writeHex`.
- `HIGHLIGHT_COLOURS`, `HighlightColour`: the four colours of a highlight. `MARK_TONES`: these and that of a found word. `highlightOn`: how one looks on a paper, so that the letters on it can be read.
  `idOfPair`, `readPairId`: the id of own page colours says both colours.
- `BOOK`, `OWN_SHELF`, `YEAR_GOAL`, `EDITION`, `FILE`, `READING_SETTINGS`, `PLAYBACK_SPEED`, `RECORDING_SOUND`, `READING_VOICE`, `OWN_FONT`, `OWN_PAGE_COLOURS`: the kinds, with `Book`, `Series`, `Wish`, `Opinion` (up to `MOST_PAWS`), `PaperBook`,
  `OriginalFile`, `PlaybackSpeed`, `OwnFont`, `OwnPageColours`, `OwnShelf` (its name up to `LONGEST_SHELF_NAME`). `Edition` is in `core.contracts`; `hasFixedPages`: whether it is made of pages, as a comic.

## Hears and sends
Nothing: the event bus does not reach this layer.

## Data it owns
The kinds above ([every field and why](../../../../docs/adr/001-what-a-reader-keeps.md)). Two editions with one `bookId` are one book.

## Switches
None: a rule of the core is always there.

## How to extend it
- **A field:** `z.optional` in `records.ts`. Any other change of a released kind is a storage step
  ([recipe](../../../../docs/EXTENDING.md)). **A setting of the pages:** `reading-settings.ts`, for one book or for all.
- **What is taken out of a title:** an HTML sign is a row of `ENTITIES`; a tag is a name in `TAG_IN_LINE`, or in
  `TAG_OF_BLOCK` when it begins a new line (all in `shown-text.ts`). Each gets a row in `describe-book.test.ts`.
- **What does not count in the order and the search:** `foldText` of `core.text`, for both. Another order: a function in `shelf.ts`.

**How fast.** 5,000 books, Node 22, 2026-12-23: the order takes 25 ms, preparing the search 25 ms, each answer 2 ms. On a
phone ten times slower an answer would take 20 ms and preparing 250: prepare once, not for each letter.

## How to remove it
It cannot be removed: import, shelf and reader need it. Its storage step stays for ever.
