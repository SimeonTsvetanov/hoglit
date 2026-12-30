# 002 · How a page of a book is shown: in a locked frame, a long chapter in pieces, pictures when they are near

- **Date:** 2026-12-23
- **Status:** accepted on 2026-12-23 by Moni's general yes to all following changes; he looks at it himself after W1-30
- **Decision id:** `DECISIONS.md`, 2026-12-23, W1-02 and W1-03

## Context

We do not write our own engine that lays a book out in pages; we copy one, `foliate-js`, and change it (A1). Before
anything rests on it, W1-02 asked one question: **is the copied engine safe, exact and smooth on a real phone, also when
pages shall end with a sentence?** That last wish is the **sentence rule**: a sentence that begins within two lines of
the bottom moves to the next page. The app gets it in wave 3; it was measured now, because it decides how the engine has
to be built.

The answer in short: **safe and exact, yes. Smooth, yes for a short text; no for a long chapter shown whole, and no for
a chapter with hundreds of pictures.** Both have an answer below.

### How it was measured

Throwaway pages in a repository of their own (on the phone its commit `14fa91c`) opened ten real books and one hostile
one, turned their pages and wrote down what the browser did. Six books are English, four Bulgarian. One comes up again
and again: *Calculus Made Easy*, below "the calculus book", whose longest chapter has 419 pictures. Nothing of that code
comes into the app.

The phone made one run. The computer made three, and one more with its processor slowed four times. The tables show the
last of the three; the slowed run stands under "Not known".

| | Phone | Computer |
|---|---|---|
| Device | Poco X7 Pro, Android 17, held by Moni | Linux, 4 processors, other programs working beside it |
| Browser | Chrome 159, an ordinary tab | Chromium 158 without a visible window |
| Window | 375 × 691 | 412 × 915 |
| Beat of the screen | 60 pictures a second | 60 |

**How to read a number.** Times are in milliseconds (ms); 1,000 are a second. A **frame** is the time between two
pictures on the screen, 16.7 ms when all is well; a longer one is a small pause, and our line is 50 ms. **Painted**
means that the text really stood on the screen, by the browser's own report. For nine of the ten covers it gives none;
those are counted in frames instead, and can look about two frames too short. Numbers of the computer say whether the
page works, not how fast a phone is: two runs there differed by up to twice. **Read ahead** means that the next chapter
or piece is read and cleaned while the reader is still in the one before it.

**The end of the phone's record is missing.** It was cut off when the text was copied. Every pass line and every answer
is there; the details behind the lines for long chapters, turns, places and the rule are not.

### Is it safe?

The hostile book tries scripts, handlers, frames and outside addresses in every place we know. First the page let one
script and one picture through on purpose, and both were seen; so "0" means "none", not "we did not look".

Three walls stand between a book and the reader, and each was also tried without the others:

| Wall | What it does | Alone, without the two others |
|---|---|---|
| **Cleaning** | takes scripts, handlers and outside addresses out of the chapter before it is shown | 0 scripts, 0 requests |
| **The locked frame** | the chapter stands in a frame that may run no script (`sandbox` without `allow-scripts`) | 0 scripts, but requests leave |
| **The policy** | the browser refuses what our page did not allow (Content Security Policy) | 0 scripts, 0 requests |

The last column is from the tests on the computer; without any wall the scripts run and the requests leave. W1-14 found
later that Chromium still opens a connection to the server of a link, an `<iframe>` or a `refresh` before the policy
refuses the request, so that server can see a visit. Only the cleaning stops that. The phone tried the three below. In
each 0 scripts ran, 0 requests left for another address, and the page stayed where it was; the computer gave the same
numbers.

| What stood on the phone | What the browser had to refuse |
|---|---|
| all three walls | nothing: the cleaning had left nothing to refuse |
| the frame and the policy, no cleaning | 26 tries: 16 pictures, 4 objects, 4 sounds or films, 2 frames |
| the policy alone | 32 tries: the same, and 6 handlers |

So **one wall may fail and the reader is still safe**; if two fail, the policy or the cleaning is enough, the frame is
not. The policy was that of the app with one addition: pictures may also come from memory (`img-src 'self' blob:`).
Inline styles stayed forbidden, although books carry their own; the engine was changed for it. That is what answer 5 of
wave 1 asked the phone to confirm.

A locked frame could also swallow the reader's finger. In Chrome on the phone a tap, a link and a selected word arrived.
On the computer a key arrived too; the phone had no keyboard. In Safari none of it arrives; what we do about that stands
under "Safari".

### Does the book open at the same sentence?

Yes. Ten places in each of two books, one Bulgarian and one English, with the sentence rule off and on: after seven
changes of size, font, margins, line height and window, 10 of 10 every time, and 10 of 10 again when the book was opened
anew. The same on the computer. A place was the chapter, the characters before it and some words around it, as
[001](001-what-a-reader-keeps.md) has it. **The words decide; the count only says where to look.** To begin a page
exactly there, a break of ours is put before that sentence before the chapter is laid out; only the page before is
short.

Ten books were also turned at random while size and window changed: 0 errors, 0 of 202 turns lost (computer: 0 of 209).

### Is it fast enough?

The lines are those of [`WAVE-1.md`](../WAVE-1.md) §2. **Bold** misses its line. Where two numbers share a cell, the
phone comes first, then the computer. A dash: the test has no line for it.

**The first page, painted.** A new chapter has 300 ms, a book 1,000 ms.

| Slowest of its kind | The sentence rule | Phone | Computer |
|---|---|---|---|
| a book from its cover, ten books | off | 235.5 | 122.1 |
| a book at a saved place in its longest chapter, ten books | off | **1,644.4** | **1,235.7** |
| | on | **1,674.6** | **1,487.4** |
| the same without the calculus book | off | 640.6 | 239.7 |
| | on | 609 | 295.1 |

| Slowest new chapter, by how it was shown | The sentence rule | up to 60,000 characters | 99,000 to 233,000 characters | 419 pictures |
|---|---|---|---|---|
| whole | off | 282.1 / 110.9 | **442.2** / **386.8** | **1,552.7** / **1,098.4** |
| whole | on | 252.1 / 178 | **508.7** / **345.9** | **1,755.5** / **1,385.3** |
| whole, read ahead | on | – | **476.6** / 231 | 203.9 / **757.2** |
| cut into pieces | off | – | 237.1 / 97.9 | **1,269.3** / **1,908.5** |
| cut into pieces | on | – | 199.7 / 174.7 | **1,463.4** / **1,345.8** |
| cut, and read ahead | on | – | 132.7 / 85.1 | 155.9 / **522.6** |

In the three rows with pieces, the test left out the chapter of 99,000 characters by mistake. On the computer its pieces
took at most 75.2 ms; on the phone they are in the part that is missing.

**Turning.** No frame over 50 ms, at least 60 pictures a second, no pause over 250 ms in 50 fast taps.

| In a chapter of 219,000 characters | Longest frame | Frames over 50 ms | Pictures a second |
|---|---|---|---|
| whole, rule off, 100 turns | **99.7** / **83.4** | **1** / **2** | 60.1 / 59.8 |
| whole, rule on, 100 turns | **100.2** / **100** | **10** / **6** | **57.5** / **59** |
| cut into pieces, rule on, 60 turns | 33.2 / **83.3** | 0 / **1** | 60.2 / 60 |

From 59.5 on, the test counts 60 pictures a second as reached. The one slow frame of the computer in the cut chapter lay
between two turns, not in a movement. It counts all the same: between the turns is where the rule works.

| 50 fast taps in a whole chapter of 99,000 characters | Right page | At rest after the last tap | Longest pause |
|---|---|---|---|
| rule off | yes / yes | 563.8 / 510.4 | 33.3 / 16.8 |
| rule on | yes / yes | 531.9 / 512.9 | **316** / 133.3 |

A turn from one piece into the next took at most 185.2 ms (computer 171.2), although nothing had been read ahead.

**The rule itself.** Pages that end inside a sentence fell from 60 % to 37 % (computer 58 % to 34 %). It cost 42 pages
on 2,087, 2 % (computer 14 on 1,305). It made **3 more nearly empty pages**, less than a third full. On the computer it
made none: 16 pages were nearly empty there, with the rule and without it. How many the phone had without it stood in
the part that is missing.

### Why it misses, and what helps

1. **A long chapter shown whole.** To show one page the browser lays out all of them. Reading ahead saves little,
   because the layout is the slow part: 476.6 ms were left. Cutting the chapter makes the layout short.
2. **A chapter with 419 pictures.** The page unpacked every picture before it showed the first word. Cutting does not
   help, because 269 of them are in the first piece. Reading ahead helps, but only for the reader who turns into the
   chapter. Whoever comes by a saved place or by the contents jumps, and nobody can read ahead for a jump. **This is
   also the 1.6 seconds of the saved place in the calculus book**, whose longest chapter it is; reading the file took at
   most 154.8 ms of them. On the computer about half of the time was the unpacking, and after it the browser needed 400
   to 800 ms more to paint.
3. **The sentence rule in a long chapter.** The rule sets breaks between pages, and after each break the browser lays
   out the whole chapter again. On the computer the longest such work took 73.3 ms in the whole chapter and 26 ms in a
   piece. On the phone the ten slow frames were gone when the chapter was cut: 0 in 60 turns, and 60.2 pictures a
   second. On a slowed processor cutting helped, but was not enough ("Not known").
4. **One frame of 99.7 ms with the rule off.** Its cause is not known: the details were in the part that is missing.
   Turns with the rule off were not measured in a cut chapter; W1-19 does that.

## Decision

We go on with `foliate-js` (A1 stands), and `engine.pages` shows a chapter like this:

1. **Three walls, always.** The chapter is cleaned, its frame may run no script, and inline styles stay forbidden. The
   policy of the app gets `blob:` for pictures and nothing else. W1-14 writes this into [`PLAN.md`](../PLAN.md) §11 in
   place of point 7.
2. **Pieces of about 15,000 characters.** Every chapter that is longer is cut between two blocks, never inside a
   paragraph and not right after a heading. The pieces are the business of `engine.pages` alone: a place, the contents
   and the length of a chapter still speak of the chapter of the file.
3. **The next piece is read ahead.**
4. **Text first, pictures when they are near.** The page appears with room kept for each picture, and only the pictures
   of this page and its neighbours are unpacked. In that chapter 412 of the 419 pictures say how large they are (counted
   in the book's file for this page). One that does not may move the text when it arrives, but never the reader's
   sentence.
5. **A place points at the beginning of the sentence** with which the page begins, or in which it begins. That settles
   what [page 001](001-what-a-reader-keeps.md) left open. **One exception:** when the sentence began far before this
   page (more than 700 characters in the prototype), or fills the whole page before it, the place is the first letter of
   the page. Otherwise a new layout would take the last turn back.
6. **The sentence rule stays, and is no setting.** The plan of the prototypes makes it one if only the rule is slow (its
   §2.2, quoted in [`WAVE-1.md`](../WAVE-1.md) §2). On this phone the numbers do not say that: slow is the layout of a
   whole chapter. In pieces no frame was over 50 ms with the rule on (60 turns), and a new long chapter was there in
   199.7 ms. The chapter of pictures is slow without the rule too. Three things stay open for wave 3: fast taps in
   pieces, the 3 nearly empty pages, and a slow processor, on which cutting was not enough.

### Which line holds in which way

A plain "yes" or "no" is true of the phone and of the computer.

| Line | Whole | Read ahead only | Cut only | Cut and read ahead | What the app builds |
|---|---|---|---|---|---|
| new chapter, text | short ones only | short ones; long ones on the computer only | yes | yes | cut and read ahead |
| new chapter, 419 pictures | no | phone only | no | phone only | text first; measured by W1-19 |
| saved place, text | yes | cannot be: it is a jump | not measured, less work than whole | cannot be | cut |
| saved place, 419 pictures | no | cannot be | not measured | cannot be | text first; measured by W1-23: 86 ms at most in six tries, Chromium 158 on the computer |
| turns, the sentence rule off | no: 1 slow frame, on the computer 2 | – | not measured | – | cut; measured by W1-19 |
| turns, the sentence rule on | no | – | phone only, 60 turns | – | cut, in wave 3 |
| fast taps, the sentence rule on | computer only | – | not measured | – | cut; to be measured in wave 3 |

### What it costs

**A piece ends like a chapter does: with a page that is not full.** A reader of a long chapter meets such a page about
every 24 to 38 pages. That is an estimate: the pieces of long chapters had 15 to 24 pages on the computer, and the same
piece has about 1.6 times as many on the phone, whose own rows for them are missing. With larger letters it comes more
often. For that he gets pages that turn without a jerk. A cut at the end of a full page would avoid it, but only the
browser knows where a page ends, and only after the layout.

### What was considered and not taken

- **Only reading ahead**, the first fallback of the plan: too slow on the phone for a long chapter, and no help for a
  jump.
- **Only cutting:** no help for pictures.
- **Saving the page breaks:** comes with the sentence rule in wave 3 ([`WAVE-1.md`](../WAVE-1.md) §7). It saves the
  search for them, not the layout, and the layout is what is slow.
- **Scripts allowed in the frame**, as the engine does today because of a fault of WebKit (bug 218086): not needed in
  Chrome, and in Safari there is another way: see "Safari".

### What is copied, and what is changed

| | |
|---|---|
| Engine | `foliate-js`, commit `78914aef4466eb960965702401634c2cb348e9b1` of 2026-05-01, MIT, © 2022 John Factotum |
| Its files | three: `paginator.js` lays out pages, `epub.js` reads an EPUB, `epubcfi.js` is needed by `epub.js`; not `view.js`. W1-13 took the last two out again: `engine.epub` reads a book without the page of a browser, which `epub.js` needs |
| Zip reader | the package `@zip.js/zip.js` 2.28.0 of 2026-12-20, BSD-3-Clause, its part without WebAssembly, `zip-core-native.js`; W1-35 took `zip-core-custom.js` instead, the same without an unpacker in JavaScript. Not the built copy inside the engine: that cannot be compared with anything |

Fifteen changes to the engine, made in 27 places. Their names are those of the prototype. W1-19 added more; the list of today,
with the lines of each, is `packages/engines/src/vendor/foliate-js/CHANGES.md`.

| Change | Why |
|---|---|
| `no-scripts-in-frame` | a book runs no script |
| `empty-frame` | the policy lets no frame load an address, so the frame starts empty, inside our policy, and the cleaned chapter is put in |
| `own-style-as-sheet`, `chapter-styles-as-sheets`, `set-styles-as-sheets` | inline styles are forbidden; the styles of the engine, of the book and of the reader become style sheets made by script |
| `quiet-after-the-end` | work planned for later still ran after the book was closed, and failed |
| `wait-for-the-chapter` | a new size while a chapter was on its way laid out an empty frame |
| `arrange-before-layout` | our breaks (the saved sentence, the sentence rule) have to be set before each layout |
| `measure-again` | a break can add a page; the engine learnt it too late and left out the last one |
| `anchor-on-this-page` | a table wider than the page led a turn back to the page before |
| `no-hold-after-a-turn` | the engine ignored every tap for 100 ms after a turn |
| `two-pages-upright` | an open Fold is higher than wide and shall still show two pages |
| `only-a-swipe-snaps` | after a tap, too, the engine moved to the nearest page, and so jumped back |
| `one-movement-at-a-time` | a touch during a turn started a second movement beside the first, and a turn was lost |
| `one-chapter-at-a-time` | a swipe and a tap at the end of a chapter asked for two chapters at once, and then no turn worked |

### Safari

Added on 2026-12-24 by W1-59. In a frame that may run no script, WebKit calls no listener of ours: not on the document, not
on an element, and not for an event that we send ourselves (its bug 218086). So no tap and no key would reach the app, and no
page would turn. Everything else that W1-59 tried works there: the walls, the columns, the turns, and what a tap does by itself.

The frame stays locked all the same. When it has loaded, we ask it with one event of ours whether we are called. If not, a
transparent element of our page, the **veil**, lies over it and takes the taps; the browser still tells us what of the book
lies under a point. Keys arrive because the focus stays in our page. Not a line asks for the name of the browser, so the veil
is gone by itself once WebKit is repaired. That has begun: its source on `main` and WebKitGTK 2.55.1 have the repair, 2.54.1
and the newest branch of Safari that we found, 7626, have not (read on 2026-12-24). The WebKit 27.2 of Playwright calls our
listeners too (GitHub, the same day), so there the veil is seen only in a frame that a test has made deaf.

What it costs in Safari:

- A reader cannot drag over a text to select it. For notes that needs a way of our own ([`WAVE-1.md`](../WAVE-1.md) §7).
- A key is lost while a `<summary>` of the book has the focus.
- Who moves the pages past the engine, as a screen reader does, can be led back once to a `<summary>` that has the focus.
- VoiceOver may find the veil and not the text when a finger explores the page. Swiping reads the text. Nobody has tried it.

The two ways that were asked before gave up more: scripts allowed in the frame would leave
the policy alone against the scripts of a book, and "no books in Safari yet" would leave out every iPhone.

## Consequences

### What the later tasks build

| Task | From this page |
|---|---|
| W1-08 | the commit, the three files and the zip reader above |
| W1-14 | the three walls and the policy; a tap, a key, a link and a selection in all three browsers |
| W1-17 | "start here" works in a piece as in a chapter; a rule gives way where it would leave a page nearly empty |
| W1-18 | the cleaned chapter keeps the size that a book gives its pictures |
| W1-19 | pieces, the next one read ahead, text before pictures; the lines above, measured for its own code; the numbers of turns and taps slowed four times, without a pass line |
| W1-23 | the saved place in a chapter full of pictures; the place points at the beginning of the sentence, with the exception of point 5 |
| W1-30 | the lines above on the phone, for the app's own code |
| wave 3 | the sentence rule on pieces: 100 turns and 50 fast taps, also slowed four times and beside the same with the rule off; why it made three pages nearly empty |

Four traps that the prototype fell into, for whoever writes `engine.pages`:

- While a chapter loads there is no frame. A tap then lands on the page around it; 1 to 8 of 50 were lost there.
- A new layout can take a turn back. After every turn look at the text: is it later than before?
- The engine only logs a failed chapter as a warning and is then without one. The reader has to be told.
- A table or a box of fixed width sticks out of the page. The engine limits only pictures.

### What Moni can still change

| Question | Recommended, and in force by his general yes |
|---|---|
| Is a page that is not full acceptable, about every 24 to 38 pages inside a long chapter, more often with larger letters? | yes; look at it again in his own book after W1-30 |
| Do we go on with this engine, as above? | yes |

**Already settled,** by the fallback he approved ([`WAVE-1.md`](../WAVE-1.md) §2) and by his answers: chapters are cut
and the next piece is read ahead; the sentence rule is no setting; the strict policy, since the phone confirmed answer
5; the page begins with the saved sentence (answer 4). The question about Safari that the plan named is answered
by the veil ("Safari", above).

### The book as one roll (0.62, 2026-12-29)

Whoever chooses "Scroll down" gets the same cleaned pieces of the same chapters, but below each other: each piece stands in a
locked frame of its own, as high as its text, in one box that the browser itself scrolls. So the three walls hold as they do
for pages, and a finger moves the text without any code of ours.

- **Pieces come and go outside the window.** What is added or removed above it may not move what is read, so the line at the
  top is held (`held-line.ts`), also when the letters change.
- **The place** is chosen as for a page: the beginning of the sentence in which the window begins. It is told when the roll has come to rest, and counts as a
  turn does.
- **PDF and comics** have a box for each page from the beginning, so the whole length is known, and only the pages near the
  window are drawn (`engine.fixed`, `roll/`).
- **Not taken:** one long document for the whole book. A book with 1.5 million characters would have to be laid out at once,
  and again after every change of the letters.

### Not known

- **The tablet was not measured.** The acceptance of W1-02 asked for it. On 2026-12-23, after the runs on the phone,
  Moni took the OnePlus Pad 4 out, because he expects it to do well. What rests on that: two pages side by side on a
  large, dense screen, twice the area to lay out and draw at each turn, perhaps at a faster beat than 60. W1-43, the
  first task that shows a book in two columns on a device, checks it by hand on the real app.
- **Battery saver, and the processor slowed four times:** not run on the phone. W1-30 reads with the battery saver on.
  On the computer, slowed four times, most lines of speed were missed, some also by what we chose. Chapters of up to
  60,000 characters, shown whole, took up to **409.9** ms. A long chapter that was cut took up to **332.4** with the rule
  on; cut and read ahead, up to 247.3. In pieces, 60 turns with the rule had **6** frames over 50 ms, the longest
  **100.1**, at **58.2** pictures a second, and a turn into the next piece took up to **335.2**. Cutting still helped:
  with the rule on, the whole chapter had 52 slow frames in 100 turns. But it had 3 with the rule off as well, so not all
  of them come from the rule. W1-19 and wave 3 measure it again. **W1-19 writes these numbers down without a pass
  line:** the prototype missed the lines for turns there, in pieces with the rule on and in a whole chapter with it off.
  Pieces with it off, which is what W1-19 builds, stand in the card of `engine.pages`. A miss there does not reopen the
  decision.
- **Safari on an iPhone and an open Fold:** not tried; both would have to be borrowed. **WebKit** did not run any of
  this. Since then a WebKit with the bug of Safari has: 2.52.6 on Linux shows, turns and hears a book (W1-59), and
  Playwright runs the same tests on GitHub. That is the engine of Safari and not an iPhone. W1-43 looks at the Fold.
- **Text before pictures** is a conclusion, not a measurement: the prototype does not have it.
- **What cutting costs:** the prototype worked out the cuts before the clock started. W1-19 measured it with the rest: it is inside its
  numbers for a new chapter.
- **Fast taps with the sentence rule in a cut chapter**, and 100 turns there instead of 60: wave 3, which builds the
  rule.
- **The three nearly empty pages that the rule added:** in which books, and why, stood in the part that is missing.
- **Hyphens:** Moni answered "not sure". W1-37 shows him 100 hyphenated words. The Bulgarian letters he found right, and
  the browser took the Bulgarian forms in all four fonts.
- **A faster beat of the phone's screen:** the browser ran at 60; at a higher beat nothing was measured.

**We decide again** when an iPhone hears no tap through the veil, when W1-19 at normal speed, or W1-30 on the phone, misses
its lines, when wave 3 finds that the rule alone is slow in pieces, or when a place is not found again in a real book.
