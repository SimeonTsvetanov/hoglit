# The sample shelf

Books and texts for the tests of every layer. Ask for one by its name; a misspelt name does not compile:

```ts
import { makeOversizedBook, readBook, readMarkedText, readRecord, readText, SOUND_BOOKS } from "@app/samples";

readBook("alice"); // the file that a reader would pick, as a Uint8Array
readRecord("alice").title; // what the book says about itself: title, author, language
readText("chestnut-yard-1"); // a chapter as plain text
readMarkedText("magi-marked").paragraphs; // the sentences of each paragraph
makeMp3({ seconds: 60, album: "Alice" }); // a recording of silence, with what it says about itself
makeStarDict([{ word: "sea", text: "salt water" }], { name: "Made up", types: "m" }); // the files of a dictionary, by their endings
makeMhtml({ html: "<html><body>Tea</body></html>" }); // a web page saved in one file, with `files` beside it
makeFb2({ info: "<book-title>Tea</book-title>" }); // an FB2 as a text
makeMobi({ text: "<h1>Tea</h1>" }); // a MOBI; with `files` an AZW3, and with a second book both in one file
makeDoc(); // an old Word file; `makeChm` makes a help file of Windows
readDjvu(); // a book of three scanned pages; `stored-djvu.ts` says what stands on them
packZip(new Map([["1.png", makePage({ width: 20, height: 30, colours: [[200, 60, 60]] })]])); // a comic; `packTar` makes a CBT
makeOversizedBook({ unpackedBytes: 301 * 1024 * 1024, claimedBytes: 1000 }); // a huge book that lies about it
```

A test that needs a book of a shape of its own packs it with `packBook`, from a map of paths and bytes.

Nothing here ships. The structure check refuses the import in code that does (rule "test code"), and
`app/test/shipped-samples.test.ts` looks for samples in the built app. In a browser test, read the book in the test, which
runs in Node, and give its bytes to the page.

## What there is

| Name | Is | Brings |
|---|---|---|
| `alice` | EPUB 3, English | a whole book of twelve chapters, made by others; no cover |
| `magi` | EPUB 2, English | made by others; a story without chapters: one entry in its contents |
| `childs-garden` | EPUB 3, English | nested contents, printed pages, verse |
| `walden-economy` | EPUB 3, English | one very long chapter; price lists as preformatted text (`<pre>`), no `<table>` |
| `chestnut-yard` | EPUB 3, Bulgarian | two chapters |
| `chestnut-yard-kepub` | KEPUB, Bulgarian | the same book in the form of Kobo |
| `alice-1`, `chestnut-yard-1` | plain text | a chapter of each language |
| `magi-marked`, `museum-letter`, `chestnut-yard-2` | marked text | where each sentence ends: two in English, one in Bulgarian |
| `damaged-cut`, `damaged-package` | broken | the second half, or the list of parts, is missing |
| `locked` | looks locked | the marks of a locked book, and noise in place of its chapters |
| `hostile` | attacks, written for this repository | scripts, outside addresses, paths out of the archive, a bomb of entities |

`SOUND_BOOKS` lists the first six, for a test that has to hold for each of them, and `ALL_BOOKS` every book. `record.json`
in the folder of a sample says more: author, licence, source, what we changed. Too large books are made by
`makeOversizedBook` and `makeCrowdedBook` while a test runs, because the test knows the limit.

`pnpm samples:write` puts all books into `samples/dist/`, to open one by hand.

A recording is never a file here: `makeMp3` and `makeWav` make a silent one while a test runs. So
is a dictionary: `makeStarDict`. An FB2 is `makeFb2` and a Kindle book `makeMobi`, and the pages of a comic are `makePage`, with what the test puts into it.

`pnpm dictionary:write <folder>` is the one command here whose file ships: the English dictionary of the app (`docs/STACK.md`, "The
English dictionary"). It stands here because it writes the same form as the made-up dictionaries of the tests.

## Add a sample

1. Make a folder in `shelf/` with one of these: `book.epub`, a book somebody else packed · `book/`, the files of a book that
   we pack, without `mimetype` · `text.txt` · `marked.txt`. The whole shelf stays below 1 MB.
2. Write its `record.json`; copy one with the same licence. Three are possible: `public domain`, `CC BY 4.0` and `ours`.
   `source.fingerprint` is the SHA-256 of the file you fetched, before any change (`sha256sum <file>`). Leave the last
   field, `fingerprint`, as 64 zeros.
3. Add the name to its list in `src/names.ts` and a row to the table above. A text also names its book in `BOOKS` of
   `src/shelf.test.ts`, or `undefined` if it stands in none.
4. Run `pnpm typecheck` and `pnpm test samples`. They say what is missing, and the last fingerprint to write down.

A book that is made when a test asks: its name in `ALL_BOOKS` of `src/names.ts`, its maker in `MAKERS` of `src/shelf.ts`,
its fingerprint in `src/made-books.test.ts`, a row in the table. The type check asks for all but the row.

The text has to come from a file whose source you can name, never from memory. Take the name, the header and the licence of
Project Gutenberg out: they are its trademark, and a book in the public domain is free without them.

## How sentences are marked

One sentence stands on each line, and an empty line ends the paragraph. Lines that begin with `#` are no text. A person or
a program that marks a text **reads** it; a program that splits sentences may not do it, because these files measure one.

- A sentence ends at a point, a question mark, an exclamation mark or an ellipsis, with the quotation mark or bracket that
  closes there, when what follows begins a new sentence with a capital letter; also inside quotation marks and brackets.
- A colon, a semicolon, a comma or a dash ends nothing, even before a capital: she whispered: “Please God, make him think I am
  still pretty.”
- It does not end where the words go on in small letters: “Will you buy my hair?” asked Della. — За мен е! — извика Мира и
  изтича в кухнята.
- A dash between two sentences begins the second one: `— Заспа — каза дядо ѝ.` and then `— Ела, да не го будим.`
- The point of an abbreviation, of an initial, of a number or of a date ends nothing by itself: Mr., проф., т.е., 1.87. It
  can be the end of a sentence as well: we begin on May 1 at 6 p.m.
- A heading and a greeting are lines of their own.
