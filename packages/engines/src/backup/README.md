# engine.backup

## What it is for
Writes and reads the backup file: a plain ZIP with everything that a reader has. Any program opens it, so nobody depends on us to get
at the own books. What goes into it, and what becomes of it on another device, is the work of `feature.backup`.

## Its door
`@app/engines/backup`.
- `loadBackups()`: loads what writes and reads, because few need it:
  - `packBackup(content, followed)`: a `PackedBackup` of the `BackupContent`; `Followed` hears how far it is and can stop it;
  - `openBackup(file)`: the `OpenedBackup`, proven byte by byte but for the files, which are proven when they are stored.
- `AboutBackup`: when it was made, and by which version. `engineBackup`: the manifest.

## Hears and sends
Nothing.

## Data it owns
The form of the file, `form: 1` in the text "about.json". Beside it lie "records.json" (by kind, as the storage has them) and `files/`, each
named with its fingerprint. The files are not compressed, because books and recordings are already.

## Switches
None: without `feature.backup` nobody calls it.

## How to extend it
**A new form** gets the next number in `backup-file.ts`, and both forms are read for ever: a backup can lie in a drawer for years. An
app that meets a form it does not know says `BACKUP_NEWER`. **A new kind of record** needs nothing here.

`lay-out-zip.ts` writes the ZIP by itself: it only adds up what stands around the files, and so a library of many GB never has to be
in the memory. `read-zip.ts` reads it with zip.js, also after another program has packed it again without compressing.

## How to remove it
Delete this folder, its door `./backup` in `packages/engines/package.json`, its two lines in `app/src/modules.ts`, and
`feature.backup`. What else goes, and what stays: `docs/STACK.md`, "The removal test".
