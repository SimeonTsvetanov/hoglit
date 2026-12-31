# shell.look

## What it is for
How the app looks. A look is one block of values, colours, fonts, corners, shadows and times, and everything else asks for
them by name, so changing the look changes every screen. It also has the pieces that all screens share.

## Its door
`app/src/shell/look/index.ts`. `Button`: the button, `kind="main"` for the one thing most readers want, `kind="danger"` only in an alert that asks before something goes. `Action`: a drawing with a word below it, for what can be done with something in hand. `DrawnCover`: the cover for a book without a picture; `coverField`: which of its colours a book has. `Entries`, `Entry`: what the reader has kept, one plate for each. `IconButton`: a round one with a drawing, such as the X; `Icon`: the drawing alone; `Segments`: a few answers in one strip; `Slider`: a line with a handle. `SearchField`: a field with what it finds in words below it, and a `picture` beside them. `TextField`: a field for a few words. `TextLink`: a quiet link in `--look-accent`, never underlined. `Row`, `Rows`: rows with a drawing on one plate. `NewsNote`: the quiet note of the shelf with something new, which can be put away.
`Section`: a heading with what belongs to it. `Water`: the water of the tide, on which the lower part of a screen stands; it sways after opening or a touch, then rests; `isLow` takes only the room it needs.
`PAGE_COLOURS`, `pageColourFor`: the four papers of a book, and the pair of the reader; `paintedWith`, `paintPage` paint any; `pairOf`: its two colours. `followLook`: hears of another look. `giveBarsTo`: the colour around the page goes with an open book. `isStill()`: whether nothing may move, for code that moves something; the times of CSS are 0 then. `shortTime()`: how long a short movement lasts. `LOOKS`, `Look`: the looks of
this build. `LOOK_CHOICES`, `LookChoice`: what a reader can choose; `useLookChoice()` says what is chosen, `chooseLook` shows and
keeps another, `startLook` reads it at the start. `LOOK`: its kind. `shellLook`: the manifest.
No part of the door: the styles, which `app/src/app.css` brings in, and `first-look.ts`, a script of its own in the page: it
shows the look before the first paint and changes it with the day.

## Hears and sends
Nothing. `feature.settings`, which calls `chooseLook`, sends `look.changed`.

## Data it owns
The kind `look`, one record `app`. `look-copy.ts` keeps a copy of its word in `localStorage`, the only one there, for the first
paint; it is written first, so it holds where the two differ. `<html data-look>` says which look is on; `showLook` alone changes it, and the colour of the phone's bar with
it. Without a choice of the reader `DEFAULT_CHOICE` holds, "automatic": Glass by day, Dusk in the evening (`look-choice.ts`).

## Switches
None: without a look there is no colour and no font.

## How to extend it
**A look.** Copy `looks/glass.css` under the new name and change its values, never their names; add the name to `LOOKS`
and one `@import` to `look.css`. `app/test/styles.test.ts` compares the names and refuses a colour anywhere else; the
screen matrix shows whether every text can be read. A look that never moves sets its times to `0ms`.
**A value.** Add it to every look; a time, `--look-time-…`, also to the block for less motion in `look.css`. A size or a space
that no look changes belongs to `design/tokens.css`. **A page colour:** `page-colours.ts`, `ui/page-colours.css`, every look; what is worked out from a pair: `own-paint.ts`.
**A colour for drawn covers:** a value in every look, a class with its ink in `ui/drawn-cover.css`, the count in `drawn-cover.ts`. **A sign in its corner:** the prop `sign`, its size in both files.
**A shared piece.** One component in `ui/`, its style file beside it and an `@import` in `look.css`. It takes no class and no style
from outside: what a screen needs differently becomes a property.
**A style of one feature** lies beside its component, which imports it, in `@layer components`; its classes begin with the
name of the feature (`library-empty`). It asks the container `page`, never the window, how much room there is.

## How to remove it
It cannot be removed. A look can, as long as one is left: delete its file, its import and its word in `LOOKS`.
