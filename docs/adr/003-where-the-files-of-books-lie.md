# 003 · Where the files of books lie: in the browser's private folder

- **Date:** 2026-12-23
- **Status:** accepted on 2026-12-23 by Moni's general yes to all following changes; he looks at it himself after W1-30
- **Decision id:** `DECISIONS.md`, 2026-12-23, W1-02 and W1-03

## Context

The app keeps the original file of every book, once, under its fingerprint ([`ARCHITECTURE.md`](../ARCHITECTURE.md) §5).
A browser offers two places for it:

- **The private folder** (OPFS): files that only our address can see, written and read like files.
- **The database** (IndexedDB), where the records are already: a file can lie there too, as a `Blob`.

W1-03 asked: **does the plan hold for 500 books on a real phone, and which of the two places is it?** It also asked what
an archive may cost before we refuse it (E-04 of [`SPEC.md`](../SPEC.md)), and whether the browser promises to keep it
all.

The answer in short: **the plan holds in both places, and speed does not choose between them.** So other reasons do.

### How it was measured

Throwaway pages in a repository of their own (on the phone its commit `14fa91c`) made 500 books of 893.8 MB together,
most of them between 0.3 and 5 MB, a few of 13.5, and imported them in a worker: read, fingerprint, title, small cover,
file, record.

- **Phone, first run:** Poco X7 Pro, Android 17, Chrome 159, in an ordinary tab, to the end.
- **Phone, second run:** the same phone, from the installed page. Moni stopped it in the middle of the import into the
  folder. So it has no number for that step, for memory and for scrolling. Its import into the database was disturbed: a
  first try was thrown away because the page was hidden, and in the second the window changed its size, as when a phone
  is turned. Its longest pause, 82.9 ms, may come from that.
- **Computer:** Chromium 158 on Linux without a visible window.

In the import of 500 books the database came first and the folder second; with the 300 MB file it was the other way
round; the six cuts took turns. So the order may have helped one or the other. Times are in milliseconds (ms) unless a
row says seconds. 1 MB is 1,048,576 bytes, and 1 GB is 1,024 MB.

### The pass lines

The lines are those of [`WAVE-1.md`](../WAVE-1.md) §2, and those that the test added for the 300 MB file and for
scrolling. All of them hold on the phone, in both places. "–": not measured.

| Line | Limit | Place | Phone, first run | Phone, second run | Computer |
|---|---|---|---|---|---|
| 500 imports: longest pause of the page | under 100 | folder | 50 | – | 16.7 |
| | | database | 20 | 82.9 | 50 |
| space used for the size of the files | 0.95 to 1.1 times | folder | 1.009 | – | 1.008 |
| | | database | 1.009 | 1.008 | 0.971 |
| the same 20 books again: files added | 0 | both | 0 | 0 | 0 |
| worker ended in the middle, 6 times: books broken or lost | 0 | both, in turn | 0 | 0 | 0 |
| end of a 300 MB file, reading 69.1 KB of it | under 300 | folder | 29.3 | 13 | 11.8 |
| | | database | 15.2 | 43.1 | 7.5 |
| longest pause of the page meanwhile | under 100 | both | 39.4 | 29.6 | 16.7 |
| scrolling 500 covers by script: longest frame | 50 | – | 17.9 | – | 16.7 |
| pictures a second meanwhile | at least 60 | – | 60.2 | – | 60 |

The 300 MB file had just been written and still lay in the memory of the system, so its times are best cases. The 69.1
KB are counted, and certain.

**The scrolling lines hold for a scroll by script, not for a finger.** When Moni scrolled the same shelf by hand, one
frame took 83.4 ms, and there were 59.4 pictures a second. He called it smooth. W1-27 looks at it again.

Written down without a line:

| What | Place | Phone, first run | Phone, second run | Computer |
|---|---|---|---|---|
| 500 imports, seconds | folder | 116.5 | – | 23.7 |
| | database | 97.8 | 109.4 | 24.9 |
| one book, the middle one of 500 | folder | 205.1 | – | 32.1 |
| | database | 167.2 | 183.2 | 33.5 |
| of it: keeping file and record | folder | 80 | – | 7.6 |
| | database | 42 | 49.4 | 5.5 |
| of it: the small cover | folder | 86.2 | – | 16.4 |
| | database | 82.2 | 83.8 | 17.1 |
| writing 300 MB | folder, in pieces, with reading | 4,521 | 5,197 | 1,424 |
| | database, at once | 7,962 | 13,115 | 3 |
| fingerprint of 300 MB in pieces | – | 3,081 | 3,117 | 1,865 |

### What the numbers say

- **Between two runs of one phone the numbers move as much as between the two places.** The large file shows it. In the
  first run its end came faster from the database, 15.2 against 29.3 ms; in the second from the folder, 13 against 43.1.
  And the database needed 13,115 ms to write what had taken it 7,962. A choice by speed would be a choice by luck.
- **In the import of 500 books the database was ahead on the phone,** 97.8 and 109.4 seconds against the 116.5 of the
  folder, but the two were not asked for quite the same. For the folder the page also waited until the system had taken
  the bytes to the disk (`flush()`); of the database it asked no such thing. That belongs to the 80 against 42 ms. And
  the 3 ms of the computer for 300 MB cannot be the writing itself: there the database answered before it was done.
- **The small cover is the slowest part of an import**, 82.2 of the 167.2 ms of a book.
- **It takes little memory.** The browser named 46.7 MB at most for page and worker, about 30 of them the test's own
  books. A 300 MB file went into the folder with 4 MB of it in memory at a time.

## Decision

**The files of books, their covers and own fonts lie in the private folder. Records stay in the database.** The approved
documents already said so; this page gives the reasons and the rules.

| What weighs | Private folder | Database |
|---|---|---|
| file and record in one step | no: two steps, so an order and a cleaning-up are needed | **yes: one transaction, all or nothing** |
| a half-written file | can be left behind; its `arrival` names it and no record `file` does, so the next start finishes or removes it | cannot be seen |
| a very large file, such as a recording of several GB (wave 2) | **written piece by piece, can be continued after an interruption** | the whole file in one step, or a scheme of our own for its pieces |
| reading a part of a file | yes | yes |
| space of a removed book | **free at once in every run** (computer) | up to 13 s late, once still not after 25 s, and never while something holds the file (computer) |
| a full disk | **silent:** a write returns fewer bytes and no error (computer) | fails loudly |
| in Android's app | **the same shape as the app's own private folder** | another shape |
| giving the file back (export) | a `File` | a `Blob`; the same for us |

The database is ahead in one thing that matters, the single step. [Page 001](001-what-a-reader-keeps.md) already pays
for it: `arrival` remembers a file on its way, and the record `file` is written last. In the six cuts of each run no
book was broken or lost. The folder is ahead where a reader would notice: a removed book frees its space, which W1-45
promises, and large recordings can come later without a second plan.

### Where it works

Read on 2026-12-23. The pages are those of Mozilla (MDN), its compatibility data 8.1.14, and the settings file of
WebKit's own source; Apple's pages could not be opened from our computer.

| | Our oldest | Private folder since | Writing piece by piece in a worker since |
|---|---|---|---|
| Chrome, Edge | 119 | 86, on Android 109 | 102, on Android 109 |
| Firefox | 125 | 111 | 111 |
| Safari, also on the iPhone | 17.4 | 15.2 | 15.2 |

- **Only a worker can use the fast way** (`createSyncAccessHandle`). The other one, `createWritable`, came to Safari
  with 26, too late for us. So files are written in a worker.
- **It can be missing.** MDN says that some browsers refuse the folder in a private window, and WebKit switches it off
  in the Lockdown Mode of an iPhone. The app then says so in words, and keeps nothing by halves.

### The rules for whoever writes it (W1-09)

1. The file first, the record `file` last. An `arrival` that is left over tells the next start which bytes to check:
   whole ones are finished, others removed. Bytes that no record names at all are removed too.
2. After writing, compare the number of written bytes with the size of the file. A full disk raises no error here.
3. Then `flush()`, and only then the record.
4. The fingerprint is made in pieces of 4 MB: the browser's own way wants the whole file in memory. On the computer that
   let the browser's process grow to about 1 GB for 300 MB.
5. Never compute free space. Chrome named 10,240 MB on the phone and on the computer alike: since version 133 it says
   "10 GB more than used", whatever is really free. Try to write, and take a "no" well.

### The limits of a book (E-04)

| Limit | Value | Why |
|---|---|---|
| the EPUB file | 300 MB | the largest that was tried; the largest of the ten real ones has 12.6 MB |
| files in it | 10,000 | real books have 12 to 2,387; the list of 12,005 was read in 267.6 ms, so the limit costs no real book |
| one file in it, unpacked | 100 MB | the most that lies in memory at once; unpacking it took 308.8 ms. The largest real one has 0.35 MB; a font written into its styles can be longer |
| all together, unpacked | 1 GB | 3.4 times the largest file. Only small books of text unpacked to more than twice their size, at most 3.6 times; the largest, full of pictures, to 1.1 times. So the limit costs no book we know |
| the list of its files | 5 MB | read in one piece before anything can be counted. 10,000 names of 100 letters take under 2 MB; a list of 195 MB, all of it comments, ended the program. Added by W1-13, as the next two |
| one file that says how the book is made, unpacked | 5 MB | container, encryption and package document are read whole into a tree, which takes many times their size |
| a chapter, a style sheet, the contents, unpacked | 16 MB | as a tree and as text they take up to thirty times their size: a chapter of 99 MB in an EPUB of 100 KB took 3.2 GB (measured 2026-12-25). The largest real one has 0.35 MB; a font written into its styles can be longer |
| the path of the package document | 255 characters | every other path is written out from it: one of 60,000 characters made 10,000 files take 8 seconds |

Too large is refused before anything is unpacked. An archive that lies about its size is let in by its list and stopped
while it is unpacked, in the test after 1,171 bytes. The limits are of the format, so they stand in `engine.epub`.

A picture is measured before the browser draws it, because its bytes do not say its work: 1 KB can hold 22,000 by 22,000 points,
which took 2 GB. A cover may have 25 million points, a picture in a chapter 50 million. A drawing (SVG) is no cover.

### The limits of a recording

| Limit | Value | Why |
|---|---|---|
| all files of one book together | 2 GB | a book of 40 hours at 64 kbit/s has 1.1 GB, one at 112 kbit/s 1.9 GB. One of 1.2 GB was tried, on a computer (below); **on a phone none**. The file is copied in pieces and played from the disk, never read whole, so its size costs time and room, not memory |
| sound files in one book | 2,000 | each is opened once for its tags |
| the list of files in a ZIP | 5 MB | as in a book |
| one part of what a file says about itself | 24 MB | the largest is its picture, which has to lie in memory |
| chapters in one file, and marks in all files of a book: with more, each file is a chapter | 5,000 | a list that somebody can scroll through |

Several files of one book become one stored file: their bytes one after another, and which of them is which in the record.
So one book stays one file, with one fingerprint, as everywhere else. The limits stand in `engine.audiofile`.

Tried once on 2026-12-24 with a made MP3 of 1.2 GB, Chromium on Linux with four cores, the built app: on the shelf after 13
seconds, the process of the page at 524 MB at most, and the sound at nine tenths of it 3 seconds after Play.

### The promise to keep the data

A browser may delete what an address keeps when the device runs out of space, unless it has promised not to
(`navigator.storage.persist()`). What the phone said:

| Moment | Promise |
|---|---|
| first run, in the tab, asked | no |
| first run, asked again after installing | yes |
| second run, from the installed page, before asking | no |
| second run, asked | yes, at once |

**So installing alone is not enough: the app has to ask.** It asks after the first import and, if the answer was no,
once more after the first import in the installed app; an import is one question, however many files it has. Not more
often: Chrome decides by itself, but Firefox shows the reader a question, and he has answered it. The words to the
reader say only what is true: "kept on this device" is no promise, and where the browser gave none, the app says that
installing helps. All books and records are kept or lost together.

Safari has one more rule (MDN): with its protection against tracking switched on, it deletes what a script has stored
after seven days in which the browser was used and our page was not touched.

### What was considered and not taken

- **Blobs in the database.** A good second choice; all its lines hold.
- **Both, the database where there is no folder.** Two ways to test for a few readers. First the words; the second way
  when somebody misses it.

## Consequences

### What the later tasks build

| Task | From this page |
|---|---|
| W1-09 | the folder, the five rules, the question for the promise |
| W1-13 | the limits, and never unpacking a whole book |
| W1-15 | when the promise is asked for |
| W1-20 | the browser's process ended in the middle of an import, by a script |
| W1-27 | a shelf of 500 books, its covers from the folder, that opens and scrolls without a long frame, also under a finger |
| W1-30 | by hand: a book added in the tab stands in the installed app |
| W1-45 | beside the used space: has the browser promised to keep it? |
| W1-46 | sharing in, by hand, with the arrived file as the proof |

**Never unpack a whole book.** The calculus book has 2,387 files in it, and all of them took 31,184.6 ms on the phone,
34,484.7 in the second run. Its 13.6 MB are not the reason; the number of files is. The app reads the parts it needs.

**The shelf of 500 books opened in 1,510.1 ms, with one frame of 1,315.9** (computer 176.3 and 83.3). There was no line
for it, but a reader would feel it. Reading the records and covers, both from the database, took 97.3 ms. Then the
prototype built all 500 books in one go, each with an address for its cover. Books outside the window were already left
out of layout and drawing (`content-visibility: auto`, pictures with `loading="lazy"`), and that was not enough. So the
app builds the first windowful, then the rest in small steps; that is a proposal, not tried. How the long frame divides
was not measured.

### Two things the phone did not prove

An answer and the record of the page disagree, and then the record counts.

- **The app swiped away during an import.** The record says "not closed: answered while the import was running". Proven
  are the six cuts of the worker, in which the browser lived on. On the computer the prototype's tests end the whole
  process and every book stays whole. W1-20 does the same with the app: Playwright starts a browser with a lasting
  profile, ends its process in the middle and opens the profile again.
- **A book shared from another app.** The answer was "arrived", the record holds no arrival. A script can show only that
  the page takes what a browser sends it. Whether Android offers the app and hands it the file, W1-46 finds out by hand
  on the real app.

A third answer, "removed", has a record that says "not removed here". In that question nothing was freed, so the phone
did not show that space comes back.

### What Moni can still change

| Question | Recommended, and in force by his general yes |
|---|---|
| Are the limits right: no EPUB over 300 MB? | yes; later a number can grow, but books that are in cannot be refused |

**Already settled:** the plan needs no other limits for the web version, because every line holds. The place of the
files is a technical choice and stands above.

### Not known

- **Do the tab and the installed app share one storage?** The two records do not know each other, although the second
  run began (20:32) before the first was copied (20:33), and it began with an empty storage and without the promise that
  the first had got. The reason is not known. Should it be so in the app, a reader who installs it later finds an empty
  shelf. W1-30 looks.
- **Safari and Firefox** ran none of this. The storage kit runs in both from W1-09 on, on GitHub.
- **On the phone:** a disk that is really full, the memory of the whole process, the space of removed books. A power cut
  was tried nowhere.
- **"Open with"** does not exist in Chrome on Android (MDN); Moni answered "not sure". W1-46 checks it on a computer.
- **How many bytes the records take:** the test kept short records of its own, so the estimate of page 001 stays one.
  W1-25 measures it, before W1-30 freezes the forms.
- **Covers in the folder:** the prototype kept the small covers in the database in both ways. What a second file for
  each book costs at an import (a file took 64.2 ms on the phone), and how fast 500 covers are read from the folder, was
  not measured. On a computer W1-27 opened and scrolled 500 books with covers of the usual sizes from there with no work
  over 50 ms (`tests/e2e/pages/shelf/many-books.spec.ts`); on the phone nobody has yet.
- **The tablet** was not measured: page [002](002-how-a-page-of-a-book-is-shown.md), "Not known".

**We decide again**, for the database, when the storage kit fails in a browser we support, when W1-20 loses a book, or
when many readers use a browser without the folder. Speed alone would have to differ by far more than two runs of one
phone do.
