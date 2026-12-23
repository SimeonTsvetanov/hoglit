// What the event of each fact carried on the day when it was first recorded. Such facts lie on the devices of readers, so a
// line here never changes. An event that loses or changes a field no longer compiles against its line. That is the guard: no
// test could find it, because the kind `fact` takes any event with any details.
import type { EventPayload } from "@app/core/contracts";
import type { RecordedEvent } from "@app/core/sessions";

/** One saved fact for each recorded event: its details, by the name of the event. */
export const SAVED_FACTS = {
  "book.added": { bookId: "b1" },
  "book.removed": { bookId: "b1" },
  "book.finished": { bookId: "b1" },
  "companion.renamed": { name: "Бодил" },
  "look.changed": { look: "automatic" },
} satisfies { readonly [Name in RecordedEvent]: EventPayload<Name> };
