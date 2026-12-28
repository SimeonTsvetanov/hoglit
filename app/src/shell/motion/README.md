# shell.motion

## What it is for
Moves what a style file cannot move by itself: a spring, water, a flight from one screen to another. Everything that moves
shares one frame loop, which stops with the last movement; an app at rest asks for no frame.

## Its door
`app/src/shell/motion/index.ts`: `startMovement`, which runs a `Movement` and returns the function that stops it. `glideToTop`: what scrolls around an element glides back to its top, as the shelf does after a book is closed; `farFromTop` says how far that is.
`liftCover` (from the shelf), `openCover` and `dropCover` (from the reader): the cover on its way into its book (`flight.ts`);
`FlightTarget`, where it lands, and `FlightScreen`, what it opens. `landInPlayer` and `leaveSound` (from the player): the same for a recording; `expectRecordings` (from the shelf) and `recordingsExpected`: one is there. `landCover` (from the shelf): the way back of a book that was closed. `playFlightsWith`, `playLandingsWith`: another module shows it, from a `Lift` to a `Flight` or a `Landing`, as the hedgehog does;
`carryCover` (from the shelf), with a `CarriedWay`: a book that is removed, or comes back. `isCoverOnWay` says whether one is just now;
without one the cover grows into the page and swings open by itself (`plain-flight.ts`). `CountedUp`: a number that counts up to where it is (`counted-up.css`). The manifest `shellMotion`.
`takeStart`: whoever calls it goes on with the `StartScene` with which the app begins, the rolled-up hedgehog of `app/index.html` (`start-scene.ts`). `isStartOn` says whether it still covers the app, `endStart` ends it, `endStartInTime` does so when nobody has taken it a few seconds after the first drawing.

**What the style files can move stays there:** a press, a colour, a sheet that slides in, with the times of the look
(`--look-time-short`, `--look-time-sheet`). The browser moves those without our code, and
the cover too: our code only says from where to where. So it moves on while a book is unpacked.

## Hears and sends
Nothing. Whoever starts a movement also stops it, when its screen closes.

## Data it owns
None.

## Switches
None. The reader's "less motion" turns movement off, not this module: `isStill` of `shell.look` then says so, and every
movement draws its end at once. It is asked at the start of a movement; one that already runs comes to its own end.

## How to extend it
**A new movement** is a function in the module that shows it. It takes the time since its start and says whether it
still moves; the example is at `startMovement`. One without an end, such as water, also asks `isStill` from time to time
and says that it is still when nothing may move any more: the loop asks only at the start. Test it by calling it with
times, without any frame.
**A kind of movement that several modules need,** such as a spring, goes here as a function that returns a `Movement`.
`requestAnimationFrame` is called nowhere else.

## How to remove it
It cannot be removed once a feature moves something: the feature names it in its `needs`.
