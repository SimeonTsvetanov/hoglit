# shell.reading

## What it is for
The open book for every module that adds something to it: notes, search, reading aloud, a dictionary. The module that shows the
book writes here which page is open, what the reader has selected, and how to go to a place; the others read it and lay their
marks on the page. So none of them knows the reader, and the reader knows none of them.

## Its door
`app/src/shell/reading/index.ts`.
- For whoever adds: `useOpenBook`, or `currentBook` outside a component: the `OpenBook` with its page, what is `Touched`,
  `goTo`, `mark` and `putDown`; `followOpenBook` calls back at every change; `openAt`, which leads to a place in any book or recording and opens it first when it is closed.
- For a list of what belongs to books: `useKnownBooks` gives the `KnownBooks`, `chapterAt` the title of the chapter around a place, `pageAt` its page in a comic, `heardAt` its chapter and second in a recording. `hasNoWords`: whether the open book has nothing to search or to read aloud.
- For the module that reads the book aloud: `OpenBook.follow` turns the page under the voice, and `OpenBook.readAloud` hands it over.
- For the module that shows the book: `showOpenBook`, `takeWantedPlace`; for the one that plays a recording: `takeWantedPlace`, `leadInRecording`.
- `shellReading`: the manifest. The kit, for tests: `madeUpBook` from `@app/app/reading/kit`.

## Hears and sends
Nothing: whoever draws asks `useOpenBook`.

## Data it owns
None. It holds the one open book in memory.

## Switches
None: without it a book opens, but nothing can be added to it.

## How to extend it
**Something new that a page can tell** is a field of `OpenBook`, filled by `tell-open-book.ts` of `feature.reader`. **What a
module draws on the page** goes into one of the slots `reader.*` (`ShellSlots` in `shell.layers`); what it does as long as a book
is open, into `reader.opened`.

## How to remove it
It cannot be removed while `feature.reader` shows its page through it.
