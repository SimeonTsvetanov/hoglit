# engine.comic

## What it is for
Opens comics: pictures in a ZIP (CBZ), a RAR (CBR), a 7z (CB7) or a tar (CBT), one for each page. The pages follow one another by the numbers in their names,
folders are chapters, and the file "ComicInfo.xml", when there is one, says the title, the writer, the series and whether the comic
goes from right to left. Showing them is the work of `engine.fixed`.

## Its door
`@app/engines/comic`: `engineComic`, the manifest. The registry finds the engine by the first file of the archive and gets a
`BookOpener`, which keeps the promises of `OPENER_KIT`. To read the code, begin with `opener.ts`.

## Hears and sends
Nothing.

## Data it owns
None. But the order of the pages, which `list-pages.ts` gives, is in the records of every reader: another order moves their places.

## Switches
Free. Switch: release. When it is off, the reader notices: Comics do not open. The shelf stays and says why.

## How to extend it
- **Another archive:** something that gives `PageFiles`, chosen in `openFiles` of `opener.ts`, and its first bytes in `knows-comic.ts`.
- **Another detail of the comic:** `comic-info.ts`.
- **The RAR and the 7z** are unpacked in a worker by `src/vendor/libarchive/`, whose README says what that cannot do. The whole archive lies
  in memory, so it may be smaller than a ZIP (`limits.ts`).

## How to remove it
Delete this folder, its door `./comic` in `packages/engines/package.json`, its two lines in `app/src/modules.ts` and its line in
`app/build/name-chunks.ts`. What else goes, and what stays: `docs/STACK.md`, "The removal test".
