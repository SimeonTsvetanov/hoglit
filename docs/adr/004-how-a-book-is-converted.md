# 004 · How a book is converted: an EPUB for almost everybody, every picture a plain JPEG

- **Date:** 2026-12-30
- **Status:** accepted by Moni, who asked for research first and then for the building without another question
- **Decision id:** `DECISIONS.md`, 2026-12-30, the converter

## Context

Moni wants a converter in the app: choose a book, choose a format, say whether the screen is small or large, save the file. And a repair
of pictures and covers, because small e-ink readers (Xteink X3, X4 and X4 Pro, Boox Picco) showed books without them. It has to
be free, Pro or off as we like, with one line. It touches `core.convert`, `engine.convert` and `feature.converter`.

Three things were researched on 2026-12-30: which formats are worth writing, why pictures vanish on e-ink readers, and what can be
done with recordings (the next step, not in here). **Where the facts come from:** the source of the open firmware CrossPoint
(2.1.0 and its tags since 1.4.1), of the decoder JPEGDEC that it uses, and of kepubify 5.1.0; pages of Amazon, Kobo, Xteink and
Boox, read through a search. **Nothing here was tried on a real reader by us.**

### Which formats

| Format | Written? | Why |
|---|---|---|
| EPUB 3, with the old contents (NCX) and the old list of important places (`guide`) | yes, first | Opened by almost every reader and phone. Send to Kindle takes it. Old readers find their contents and the cover. |
| KEPUB | yes | A Kobo opens it with its own, quicker reader, with statistics and marks. |
| FB2, DOCX, HTML, TXT, Markdown | yes | Small to write, and each has its readers: PocketBook and Boox, Word, a browser, notes. |
| CBZ | yes, for books of pages | Every comic app opens it. |
| AZW3 | later | The only way onto a Kindle by cable. It is about 1,400 lines, and nobody should write them without a Kindle to try them on. |
| PDF | later | A printer's page fits no reader; whoever wants one can print. |
| MOBI | no | Amazon has taken it from nobody since 2023. |
| KFX | no | Only programs of Amazon can write it. |

### Why pictures vanish

| What stands in the book | What happens | What the repair does |
|---|---|---|
| A JPEG in steps (progressive) | Old firmware shows nothing; the new one shows it at an eighth of its size, blurred | Draws it anew as a plain JPEG |
| WebP, AVIF, BMP, SVG | Small readers do not know them, and go by the ending of the name | The same, with the ending `.jpg` |
| CMYK, 16 bits, a rare division of colours | Wrong colours or nothing | The same |
| A picture much larger than the screen | Too little memory: an Xteink has 380 KB of it | Fits it into the box of the screen |
| A cover inside a drawing (`<svg><image>`) | Ignored by CrossPoint before 1.5.0 | Writes a plain `<img>` |
| A cover that is not named as one, or only in one of three ways | The shelf shows a grey page | Names it in all three: `cover-image`, `<meta name="cover">` and `guide` |
| No cover at all | A grey page | Draws one with the title and the author |
| A new book under the name of an old one | A Boox Picco keeps the cover by the name of the file | The name of the screen is a part of the name |

**What no repair can do.** The software with which an Xteink X3 or X4 is sold draws no pictures inside an EPUB, whatever they are: its manual
says that they may not be shown, and another developer tried eight kinds on both devices. With CrossPoint on them they are there.
What the X4 Pro does is unknown. The app says so where the small screen is chosen, and promises nothing.

## Decision

**A book is read as the app reads it, and written anew.** The converter takes any opened `Publication`, makes a clean tree of each chapter
and writes only what readers know: no script, no address on the web, no font. Everything is written by our own code, in the device of the reader.

**A repaired picture is always a plain JPEG within the box of the screen:** 528 × 800 without colours for a small one, 1264 × 1680 for a
medium one, 1860 × 2480 for a large one. One that is so already goes along untouched. Without the repair pictures stay as they
are, unless the format does not know their kind.

**Long chapters are cut** at about 150,000 characters, because the smallest readers cannot hold more. No letter is lost.

Not taken: **to change the EPUB in place**, which would keep the design of its maker, but also each fault that made it fail, and would work
for one format only. **Calibre, fb2cng** (GPL), **MuPDF, kepubverto** (AGPL): their licences do not go with a closed app.
**A list of devices** instead of three screens: it is old after a year, and most readers do not know their model.

## Consequences

- One way for sixteen formats in and eight out: a new one is a writer, not eight new ways (`EXTENDING.md`, "A file for another reader").
- The fonts and the finer design of a book are gone in the new file. The book on the shelf stays as it is.
- From a PDF only the text comes out. A scan or a comic stays pictures.
- A book with a password is refused, as everywhere in the app.
- **To be checked:** a new file of each kind on a real Picco, Xteink and Kindle. EPUBCheck 5.3.0 found no fault in twenty converted files, and
  nine FB2 files fit their schema, but a valid file is not yet one that a device shows.
- **What would make us decide again:** a Kindle to try AZW3 on; readers of Xteink who ask for its own format XTC, which is ready pages.
