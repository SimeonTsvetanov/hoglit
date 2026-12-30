// What every event carried when it was first released: one payload for each form that it can have. The compiler holds an event
// of today against its line here, and ../released-payloads.json remembers the lines. Why nothing here may change: old facts on
// the devices of readers hold these payloads, and a listener counts on every field that an event has ever had.
import type { EventName, EventPayload } from "../events.ts";

/**
 * The saved payloads, by the name of their event.
 *
 * An event that loses or changes a field no longer compiles against its line. A line is only ever added: for a new event, for a
 * payload with a new optional field.
 */
export const SAVED_PAYLOADS = {
  "book.added": [{ bookId: "b1" }],
  "book.removed": [{ bookId: "b1" }],
  "book.finished": [{ bookId: "b1" }],
  "position.changed": [{ editionId: "e1" }],
  "session.ended": [{ sessionId: "s1", editionId: "e1", activeSeconds: 600 }],
  "session.removed": [{ sessionId: "s1" }],
  "chapter.ended": [{ editionId: "e1" }],
  "note.changed": [
    { noteId: "n1", change: "added" },
    { noteId: "n1", change: "edited" },
    { noteId: "n1", change: "deleted" },
  ],
  "companion.grew": [
    { kind: "growth", sessionId: "s1" },
    { kind: "level", level: 2 },
    { kind: "find" },
  ],
  "pro.changed": [{ change: "bought" }, { change: "restored" }, { change: "refunded" }],
  "job.changed": [
    { jobId: "j1", change: "progressed" },
    { jobId: "j1", change: "finished" },
    { jobId: "j1", change: "failed" },
  ],
  "room.changed": [{ itemCode: "armchair", place: "window" }],
  "companion.renamed": [{ name: "Бодил" }],
  "look.changed": [{ look: "automatic" }],
  "reward.earned": [{ code: "day-300" }],
  "history.deleted": [{ at: 1_798_300_800_000 }],
} satisfies { readonly [Name in EventName]: readonly EventPayload<Name>[] };
