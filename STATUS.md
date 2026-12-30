# STATUS — Hoglit

**Updated:** 2026-12-30 · **Stage:** wave 1, "First book" (`docs/WAVE-1.md`)

## Done in wave 1
Tasks W1-01 to W1-43, W1-45, W1-47 to W1-49, W1-54, W1-55, W1-57 to W1-59; of wave 2 the first audiobook. What each decided stands under its number in
`docs/DECISIONS.md`, what each built in the card of its module (`docs/MODULES.md`). To know without looking further:
- All stored data has one design, `docs/adr/001-what-a-reader-keeps.md`; released steps are locked (`docs/STACK.md`). A file finds its engine by content (`openerOf`). Test books and texts in both languages lie in `samples/`.
- Chromium, Firefox and WebKit test the screens and the storage on GitHub; a commit is checked once (`docs/COSTS.md`).
- Green commits on `main` are published at `app.hoglit.com` by GitHub. A privacy page stands beside the app, `/privacy/`.
- The review at the end of the wave is repaired, and the home screen, the room and the open Fold redone (2026-12-25). The repository is public
  since that day, so GitHub checks and publishes again without a limit of minutes (`docs/COSTS.md`). `nightly.yml` runs on Fridays.
- The heart beside the hedgehog is the reading of today against a goal that the reader can move (0.7). 100 rewards for life and a seal for every year (0.8).
  A day with twenty minutes is a step of growth, and a lighthouse counts those of the month (0.9). Every level gives a thing for the room (0.10),
  every step a find from the sea (0.11), every finished book something to wear (0.12), earned rewards hang in the room (0.13), and guests lean on its window (0.14). Bookmarks, highlights and notes, saved as a file (0.15), and a search in the book (0.16). A thing in the room says what it is and stays where it is (0.17). A held word has its two handles at once (0.18). A voice of the device reads a book aloud (0.19). A dictionary explains a held word and keeps it in My words (0.20). A backup puts everything into one file and brings it back (0.21). FB2, TXT, Markdown, HTML and SFB open too (0.22), MOBI and AZW3 (0.23), comics as CBZ and CBT (0.24), PDF (0.25), comics as CBR and CB7 (0.26), and DOCX, ODT and RTF (0.27): every format of the plan. The hedgehog brings a new book on a rope or with a rod (0.28), opens a book itself (0.29) and puts it back as a ball (0.30). The file window of the Android app gives recordings too (0.31), and the hedgehog brings one with its headphones on (0.32), and goes into its room through a door (0.33). It celebrates the goal of the day, a new level and a finished book (0.34), carries a removed book away and hangs up what the reader gives a place in the room (0.35), and looks with its glass in a book and in the dictionary, while the numbers of the reading count up (0.36). A recording plays and stops only with its button, and no scene begins before it is drawn (0.37). It greets whoever opens the app, and as a baby it is the icon (0.38). The app begins with it, rolled up, from the first picture on (0.39). Whoever likes signs in with Google, and the hedgehog and the reading are on all their devices (0.40): the server stands at `api.hoglit.com` with its database in the EU, for 20 invited adults (`docs/PROFILE.md`). The menu leads there (0.41). A large window has everything on one line down its middle: the hedgehog, the book to continue, the others (0.42). A new profile needs an invitation, one tap signs all devices out, and files from outside are looked at more strictly (0.43). Books stay on their own device (0.45), a picked file is read where it lies on Android (0.47), notes and links in a book open (0.51), and the room is the first cabin of a ship that grows with the level (0.54, `DECISIONS.md` of 2026-12-28). What moves in a scene is an HTML box with one animation for each property, and `pnpm e2e --project smooth` proves it in a browser that draws as a phone; small notes leave by themselves, and a closed book leaves the shelf at its top (0.59). The Android app asks for the full speed of the screen on every return, and its trial can measure how it moves (0.60). A warm light can lie over the pages of a book (0.61), and whoever likes scrolls down through the whole book instead of turning pages (0.62). A book becomes a file for another reader, with pictures that an e-ink screen shows (0.63, `docs/adr/004-how-a-book-is-converted.md`), and a recording becomes one file or a file for each chapter, with the same sound (0.64). The pictures in a text have a small glass, and the hedgehog leads through its monocle to the picture, which fingers make larger (0.65); a tap on the picture itself does the same (0.66). On Android a second copy keeps the records when the web view is emptied, and a page that has ended comes back to its book (0.67).

## Next
A fault that only Firefox has (`places.spec.ts:200`; `dress.spec.ts:66` was the test itself, to be seen there), and the rest of the screens
in WebKit, which no run has finished yet. Then the order of `docs/WAVE-1.md` §4. What is proven and what is still open: `docs/WAVE-1-PROOF.md` (W1-56).

## Waiting for Moni
- A lawyer for the open points of the legal check; W1-50 and W1-51 cannot be finished without the answers, and W1-56 waits
  with them. A clean source for „Бай Ганьо“, or another book.
- By hand: the first sign-in, "My data" and "Delete my profile", then the invited readers one by one. On the Poco: kill the app while reading, and what ten years of sessions weigh (W1-25).
- The rule that makes a red check block merging into `main`, and a yes or no to Wrangler with its LGPL-3.0 (`docs/STACK.md`).
- Training bots of AI companies: allow or refuse. The public texts are drafts to read (`site/`, `store/`).

## Done before: stage 0, the skeleton
T-01 to T-21 and T-23 to T-26 (`docs/PLAN.md` §12): an empty app in which every promise is checked. T-22: the Android shell (`android/README.md`):
sound with the screen off, opened and shared books, volume keys, a folder of the phone for books. No phone has tried it yet (W1-53).
