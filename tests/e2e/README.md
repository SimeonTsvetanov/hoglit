# Browser tests

What only a real browser can show: what is drawn where, what a key does, what works without a network. Everything else
is a unit test beside its code. `pnpm verify` does not run these tests; `pnpm e2e` does.

```bash
pnpm exec playwright install --no-shell chromium      # once
pnpm e2e                                   # all of them, in Chromium
pnpm e2e --project matrix                  # one group: pages, matrix, shipped or smooth
pnpm e2e --project matrix -g "main.shelf"  # the tests with this in their name
pnpm e2e --debug tests/e2e/pages/app       # step by step, in a window one can see
```

**Two runs at once**, from two copies of the repository or from one: give the second a port of its own. It takes that
one and the next, and builds and writes its pictures into folders with the number in their names.

```bash
E2E_PORT=4390 pnpm e2e                     # without it: 4290 and 4291
E2E_BROWSERS="firefox webkit" pnpm e2e     # other browsers; first `pnpm exec playwright install firefox webkit`
```

**How fast do the pages turn?** `book-pages/speed.spec.ts` checks that a line is reached. With a number it writes down what it
measures instead, on a processor made so many times slower: 4 as in the card of `engine.pages`, 1 for full speed.

```bash
E2E_SLOWED=4 pnpm e2e speed --project pages --workers 1
```

## What lies where

| Folder | Holds |
|---|---|
| `support/` | `test.ts`, our `test` and `expect`: a page that writes an error or misses a file fails its test. `windows.ts`, the test windows and the camera. `window-tools.ts`, how each browser gets its window, with `played-foldable.ts` for those that know no hinge. `profile.ts`, a browser with a profile, as readers have one. `outside-drag.ts`, a file from the desktop dropped on a page, in Chromium only. `drag-mouse.ts`, a mouse dragged over the text of a book. `given-files.ts`, samples picked in the file window. `go-to-screen.ts`, the way to any screen, also to one that needs a book. `exceptions.ts`, what a browser cannot do. `run-settings.ts`, the ports and browsers of a run, and which specs run in all three |
| `pages/<name>/` | a **test page**, a small page with one part of the app, and the specs that open it. `app` is the whole app with every module awake; `reader` is the app with one prepared book whose place outlives a reload; `book-pages` shows chapters of books, also of the hostile one, with each wall alone, and turns their pages; `bad-screens` and `sound-screen` are there for the proofs of the matrix |
| `matrix/` | the **screen matrix**, below |
| `shipped/` | specs of the app as it ships: security policy, offline, a new version and what is kept when it is first used (each with two builds), size |

**A test is quicker than a finger.** A click within half a second and 44 px of the one before presses nothing when another
screen, another book or another note lies there now: `shell.layers` takes both for a double tap. Press with a key, or wait
as a reader does.

**A new test page** is a folder with `index.html` and `page.ts`, and a line in `pages/vite.config.ts`.

## Three browsers

Chromium runs everything. **Firefox and WebKit**, the browser inside Safari, run what depends on the browser most: the
screen matrix with its proofs, the storage kit with its failures, the pages of a book with its walls, the window kit, the
files kit with a drag by a real mouse, and the proof that a test hears a page which complains. They do so on CI, where
`pnpm e2e` takes all three by itself. A cloud session may install no browser, so there `pnpm e2e` is Chromium alone.

**A spec joins them** with a line in `SPECS_FOR_EVERY_BROWSER` in `support/run-settings.ts`.

**What a browser cannot do** stands in `support/exceptions.ts`, each test with its reason. Nothing is skipped: lint
refuses `skip` and `fixme` in this folder. Such a test still runs and has to fail. If it passes, it is red with "Expected
to fail, but passed": then take its line out. Only a test that hangs, with `hangs` in its line, does not run there.
`support/exceptions.test.ts`, a part of `pnpm verify`, asks Playwright for its list of tests: it refuses an exception that
names no test, and a test of the matrix or the kits that runs in Chromium only, except the screens that are left out
below. An error that a browser writes into the console although nothing is wrong stands there too, in `HARMLESS_COMPLAINTS`,
for that browser and one test page.

**When a run on CI is stopped** by its time limit, look in its log for `RED`: `support/tell-at-once.ts` writes there what
went wrong in each test as soon as it is over. The list of Playwright tells it only at the very end.

**The windows** are the same in all three. Playwright sets the size. A hinge and a posture exist in Chromium only; for
the others `support/played-foldable.ts` puts into the page what the browser of a foldable would answer to a script. So
the app divides its pages there as well, and what is seen is how that browser draws them. What it does not show: that a
real Firefox or Safari tells of a hinge, which today neither does. A style file that asks for a hinge would find none;
ours leave that to `platform.window`. In Chromium `pages/window/played-foldable.spec.ts` compares the played answers
with the real ones.

## The screen matrix

`matrix/matrix.spec.ts` opens every screen of every module and runs the **screen checks** on it. The list comes from
`MODULES`, so **a new screen joins by itself**, with its line in the `slots` of its manifest; a new look joins with its
line in `LOOKS`, a new language in `APP_LANGUAGES`, a new window in `TEST_WINDOWS`. The matrix opens a screen by its address.
An address names no book, so for a screen of the layer `full` it adds the prepared book, `alice` of the sample shelf, and
presses its cover (`support/go-to-screen.ts`). `removed/` and `shipped/security-policy.spec.ts` go the same way. **The page of a
book** stands in a frame that no check can look into. So its element has the attribute `data-book-pages`, and the checks ask
two things of it: nothing lies over it, and something on it can be read.

| Check | Finds |
|---|---|
| `cut` | a screen wider than its page; a text or control over the edge of a box where nobody can scroll to it; a label that sticks out of its button |
| `covered` | a text, a control or the page of a book under something else, seen or not; lines of one text that lie on each other |
| `contrast` | a text, also in a field, below 4.5:1 (large text 3:1) to the pixels behind it, looked at every 12 px at most; a control without a text below 3:1; a page of a book on which nothing reaches 4.5:1; a text that is not in the picture at all |
| `targets` | a control smaller than 24x24 px, a main action smaller than 44x44 |
| `axe` | what [axe](https://github.com/dequelabs/axe-core) finds with every tag of WCAG 2.x A and AA: a control without a name, or with another name than it shows; a wrong role, language, list, table or title. Without its rules for contrast and for small targets, which `contrast` and `targets` judge more strictly |
| `rest` | a frame asked for, an animation, or any other change of the window, while nobody does anything; a screen that shows how something goes on is asked with less motion (`NEVER_AT_REST`) |
| `focusRing` | a control on which one cannot see the focus, also because a fixed bar lies over it |
| `textSize` | a text that stays small when the reader asks for larger letters |
| `keyboard` | a control that neither Tab nor an arrow key reaches, a strange order, a trap, an Escape that does not close or loses the focus. The way out may stand behind a button that is folded (`aria-expanded`) |

What lies below the first screenful counts too. Only a change that `rest` finds by comparing pictures has to be in the
window as the screen opens: a loop and an animation are found everywhere.

**What runs.** One test for each screen × language × look × window. Within it:

| Checks | Text size | Windows |
|---|---|---|
| `cut`, `covered`, `contrast`, `targets` | 100 % and 115 % | all |
| the same four | 200 % | the smallest only: it has the least room |
| `axe`, `rest`, `focusRing`, `textSize`, `keyboard` | 100 % only | all |

`shipped/privacy.spec.ts` runs them on the privacy page too, which is no screen: `cut`, `covered`, `contrast` and
`targets` in every window, language and colour scheme, and in the smallest window also `axe`, `rest`, `focusRing`, `textSize`
and text at 200 %.

Firefox and WebKit see each screen in Bulgarian, whose words are the longest: Glass in every window, and each other look in
three, the smallest phone, the open Fold and the monitor. English they see in Glass on the smallest phone. The rest has
the tag `@chromium-alone`. A look changes colours and moves nothing, a shorter word finds room where a longer one did,
and Chromium sees all of it.

**Large text** may have 3:1 in the check `contrast`, as WCAG allows. The plan asks for 4.5:1 for every text (AC-13), so
`support/look-contrast.test.ts` calculates that from the values of each look, for every ink where it may stand.

So never tried on a screen: 200 % in any window but the smallest, and the last four checks with larger text
(`textSize` doubles the letters itself). Nothing else is left out.

The matrix puts the look on the page itself, so the hour of the day does not matter to it. A test that depends on the
hour sets the clock: `shipped/look.spec.ts`.

On 2026-12-23, with 3 screens, 2 languages and 1 look, these were 48 tests of about 2 s each in Chromium: 50 s, two at a
time, on a busy computer with 4 cores; the proofs of the checks take 40 s more. On CI Firefox and WebKit run them all too;
there one such test took 3.4 s in Chromium, 3.2 s in Firefox and 6.9 s in WebKit on the same day. On 2026-12-24, with 4
screens and 2 looks, they were 128 in Chromium and 88 in each of the others, and 48 there since then. The time grows with every
screen and look. When it hurts again, the other two browsers can see all but the smallest window only at night; `--shard=1/4` divides the tests between computers, but each
of these is one more job, paid up to a full minute (`docs/COSTS.md`). Do not leave a combination out without changing this
table.

## Smooth on a phone

The group `smooth` runs the specs with scenes (`SPECS_WITH_SCENES` in `support/run-settings.ts`) once more, in a Chromium that
draws as a phone does: three device pixels for one of CSS, in the whole browser. There Chromium refuses the same animations
as on a phone, and `support/refused-animations.ts` asks it which. A test is red when one was refused for a reason that a scene
can do something about. It runs with `pnpm e2e --project smooth` before a release, and at night; a push does not wait for it.

```
Error: These animations would stutter on a phone.
+ "g class='room-put' · script · the target is an SVG element, which a phone cannot move this way"
```

**What to do:** move an HTML box around the drawing instead of the drawing, and give each box one animation for each property
at a time (`docs/DECISIONS.md`, 2026-12-28). An element that has to move inside its drawing stands in `MOVES_IN_ITS_DRAWING`
in `support/test.ts`, with the reason. **A spec with a new scene** joins with a line in `SPECS_WITH_SCENES`.

## When a test is red

The message has one sentence for each fault: what is wrong, where, and what to do.

```
✘ [matrix] › matrix.spec.ts › bg › main.shelf, glass, smallest phone
  Error: cut, text at 200 %
  + "button “Настройки” reaches over the edge of div.layers-page, and nobody can scroll to the rest. Let …"
  attachment #1: cut (image/png)   test-results/…/cut-….png
```

A ✘ alone is not yet red: some tests have to fail, the proofs and the exceptions of a browser. Playwright draws them so and
counts them as passed. What counts is the list at the end.

Read from the top: language, screen, look, window; then the check and the text size. The picture shows the window as
the screen opens; what a sentence names can lie further down. To see it yourself:
`pnpm e2e --debug --project matrix -g "main.shelf, glass, smallest phone"`.

When the check is wrong and the screen is right, put what alarmed it on `pages/sound-screen`, see it red there, and
correct the check. Never make an exception for one screen.

## A new screen check

1. Write `matrix/browser/<name>.ts`: a function that takes the element of the screen and returns sentences. It runs
   inside the page; `drawn.ts` gives it the texts and controls, `holders.ts` scrolls to them, `picture.ts` reads the
   pixels of the window.
2. Add it to the list in `matrix/browser/browser-checks.ts` and to one of the two in `matrix/screen-checks.ts`.
   A check that needs Playwright itself is a function there instead, and needs no file in `browser/`.
3. **Prove it:** draw the fault on a new screen of `pages/bad-screens` and add its line to `matrix/proofs.ts`. Let it miss
   the limit by as little as it can, 23 px for 24, or nobody notices when the limit of the check slips. `proof.spec.ts`
   wants each bad screen to be blamed by its check and by no other, unless the line names a second one that may see it
   too; a check without a proof fails it. What is legal and looks like the fault goes to `pages/sound-screen`.

## Not checked here

- What axe can only suspect (its "incomplete" results), and the text inside the frame of a book, which its publisher wrote.
- States of a screen after a press: the matrix sees each screen as it opens.
- Words that CSS writes with `content`, and the letters of a picture: they are no text of the page. In a field and in a
  half-transparent box `contrast` reads the strongest pixel of the letters, so a gradient there can hide a pale part.
- A text cut by `clip-path` or a mask, unless nothing of it is left. `cut` knows only boxes that hide what reaches over
  their edge.
- A loop that took its own copy of `requestAnimationFrame` before the check began and draws nothing. `rest` sees every
  other loop, because it draws or asks again.
- A tick box or radio button that shows itself by a shadow or its `::before` alone. `focusRing` takes it for a
  clear one, for which something else is drawn, and is content with a ring as long as the one around 24x24 px.
- Text that lies half under a line or a shadow, a word broken in the middle, two buttons without a gap. A person looks.
- A walk backwards with Shift+Tab, WCAG text spacing, a real screen reader, a real phone, Safari on an iPhone or a Mac
  (WebKit on Linux has its engine, but other fonts and other keys).
