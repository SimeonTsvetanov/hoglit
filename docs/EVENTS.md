# EVENTS — what modules tell each other

Written by `pnpm generate`; never edited by hand. From the event map, [`events.ts`](../packages/core/src/contracts/events.ts), which also says what each event carries, and from the module list, [`MODULES.md`](MODULES.md), which says what is not built yet.

| Event | Meaning | Sent by | Heard by |
|---|---|---|---|
| `book.added` | A file was imported or downloaded | `shell.import` | `shell.recorder`, `feature.library`, `feature.player` |
| `book.removed` | A book left the library | `feature.library` | `shell.recorder`, `feature.player`, `feature.profile` |
| `book.finished` | A book was read or heard to its end, not skipped or jumped to, or the reader says that it is finished | `feature.library`, `feature.reader`, `feature.player`, `feature.readaloud`, `feature.gameplay` | `shell.recorder`, `feature.library`, `feature.companion`, `feature.stats` |
| `position.changed` | The reading or listening place moved | `feature.library`, `feature.reader`, `feature.player`, `feature.readaloud` | `feature.library`, `feature.sync`, `feature.kosync`, `feature.readlisten` |
| `session.ended` | A reading or listening session closed, with its active minutes | `shell.recorder` | `feature.about`, `feature.companion`, `feature.reminder`, `feature.profile`, `feature.stats`, `feature.rewards` |
| `session.removed` | The reader has taken back time that they had written down by hand | `shell.recorder` | `feature.companion`, `feature.reminder`, `feature.profile`, `feature.stats` |
| `chapter.ended` | A chapter was finished, by reading or by listening | `feature.reader`, `feature.player`, `feature.readaloud` | `feature.companion` |
| `note.changed` | A highlight, note or bookmark was added, edited or deleted | `feature.notes` | `shell.recorder`, `feature.sync`, `feature.noteexport` |
| `companion.grew` | Growth, a new level or its gift, or a find from the sea | `feature.companion` | `shell.recorder` |
| `pro.changed` | Pro was bought, restored or refunded | `feature.pro` | `feature.sync` |
| `job.changed` | A long job made progress, finished or failed | `engine.jobs` | `feature.aivoice`, `feature.gamemaker` |
| `room.changed` | A thing in the room was placed or moved | `feature.companion` | `shell.recorder` |
| `companion.renamed` | The hedgehog got its name, or a new one | `feature.companion` | `shell.recorder`, `feature.profile` |
| `reward.earned` | The reader has earned a reward | `feature.rewards` | `shell.recorder`, `feature.companion`, `feature.profile` |
| `history.deleted` | The reader has deleted the reading history on this device | `feature.help` | `feature.profile` |
| `look.changed` | The look of the app was changed, or set to follow the day | `feature.settings` | `shell.recorder` |
