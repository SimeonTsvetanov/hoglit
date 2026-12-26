# feature.backup

## What it is for
Puts everything that a reader has into one file, and brings it back here or on another device. Nothing leaves the device by itself: the
reader decides where the file goes. How the file is written is the work of `engine.backup`.

## Its door
`app/src/features/backup/index.ts`.
- `featureBackup`: the manifest. Its parts are a section in Settings and two sheets. While there is one to restore a backup, the first run
  has the button "I already have a hedgehog".
- `loadBothWays`: the rules and both ways, for the test over the whole app, `app/test/backup.test.ts`.

## Hears and sends
Nothing.

## Data it owns
None. `CARRIED_KINDS` (`carried-kinds.ts`) says of every kind of every other module whether it goes along, and which of two
records wins.

## Switches
Free. Switch: release. When it is off, the reader notices: No manual backup.

## How to extend it
**A new kind of record** gets a line in `CARRIED_KINDS`, or one with its reason in the list of `app/test/backup.test.ts`. That test
fails until one of the two is done. The rules, and why nothing counts twice: `docs/adr/001-what-a-reader-keeps.md`, "What a
backup takes along".

Files: `save-backup.ts` the way out, `restore-backup.ts` the way back, `use-pack.ts` and `use-restore.ts` both on the screen.

## How to remove it
Delete this folder and its two lines in `app/src/modules.ts`. What else goes, and what stays: `docs/STACK.md`, "The
removal test".
