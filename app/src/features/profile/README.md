# feature.profile

## What it is for
The way into the profile, and everything that a reader can do with it: sign in with Google, have the hedgehog and the reading on every
device, see what we hold, sign out, delete. Books stay on the device where they are. Whoever does not sign in misses nothing else.

## Its door
`app/src/features/profile/index.ts`: `featureProfile`, the manifest. Its parts are the screen `main.profile`, to which Google also sends
the reader back, the alert before the deletion, a row in the menu and a section in Settings that lead there, a note on the shelf, and the button on the first screen of the first run.

## Hears and sends
Hears `session.ended`, `session.removed`, `book.removed`, `reward.earned`, `history.deleted` and `companion.renamed`: a moment later both sides are made the same. What
sends no event, such as a thing in the room, goes along the next time. It sends nothing.

## Data it owns
None. It writes `bookListChoice` of `core.sync` once, to end a list that an earlier version has shared; the key to the profile is `signedIn` of `platform.profile`.

## Switches
Free. Switch: release. When it is off, the reader notices: The hedgehog lives only on this phone and in the backup file.

## How to extend it
Files: `profile-words/` what the opened profile says, loaded with it; `profile-store.ts` how it stands, for all who draw it; `when-to-catch-up.ts` when; `book-list.ts`
takes back the list of books of the versions before 0.45. **What goes along** is decided by `core.sync` alone. The rules behind the screens, with their reasons: `docs/PROFILE.md`.
What comes from another device is shown when the app begins anew, `startAnew`: the screens have read what was there before.

## How to remove it
Delete this folder and its two lines in `app/src/modules.ts`, its two places `profile` in `packages/core/src/contracts/places.ts`, and its icon in the menu. What else goes, and what stays: `docs/STACK.md`, "The removal test".
