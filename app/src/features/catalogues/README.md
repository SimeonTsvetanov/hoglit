# feature.catalogues

## What it is for
Free books inside the app: about 3,000 to read from Project Gutenberg and 2,000 to listen to from LibriVox, and the few that both have in
Bulgarian. Look through them by topic or search for a title or an author, touch one, and the hedgehog brings it to the shelf.

## Its door
`app/src/features/catalogues/index.ts`.
- `featureCatalogues`: the manifest, with the screen `main.free-books`, the sheet `sheet.free-book` and a row in the menu.

`@app/app/free-book` is for `scripts/free-books/` alone: `FreeBookRow` is a row of the lists, `TOPICS` with `Topic` what it can be about,
`LIST_LANGUAGES` with `ListLanguage` what it can be written in, and `readRows` makes a `FreeBook` of each, with its `Medium`.

## Hears and sends
Nothing.

## Data it owns
None. A book that was brought belongs to the shelf like any other.

## Switches
None. `"feature.catalogues"` in `app/src/dormant.ts` puts it to sleep; its row in the menu and the button on the empty shelf go by themselves.

## How to extend it
The lists come with the app (`lists/`), so a search asks nobody. A library is asked only for the files of the book that the reader takes.
**The lists anew,** each January, when the works of one more year are free: `pnpm lists:write <folder>`. `scripts/free-books/choose.ts` says
who may be in them: everybody who wrote or translated the book died more than 70 years ago.
**A language:** its two files in `lists/`, its line in `load-lists.ts`, its name in `later-words/`: `docs/EXTENDING.md`, "A catalogue".
**A library:** `libraries.ts` knows its pages and files. Its address goes into `app/build/security-policy.ts`, into `BringPlugin.kt` and into the
privacy page.

## How to remove it
Delete this folder, its two lines in `app/src/modules.ts`, `scripts/free-books/` with its line in `package.json` and in
`structure.config.json`, and `./free-book` in `app/package.json`. What else goes, and what stays: `docs/STACK.md`, "The removal test".
