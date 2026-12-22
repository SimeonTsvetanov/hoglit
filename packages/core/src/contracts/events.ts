// Every event of the app: its name, what it means and what it carries. Features talk to each other only through these.
// The bus (shell.events) and the manifests are typed from this table. Until T-13 the documents are generated from
// docs/architecture/modules.mjs instead; paper.test.ts keeps the two lists equal.

/**
 * What one field may hold: a value that survives being written as JSON. A time is a number or an ISO text.
 *
 * Lists and nested objects are left out on purpose: they would be copies of what the stored record already holds.
 */
type PlainValue = string | number | boolean;

/**
 * What an event may carry: named fields with plain values.
 *
 * Write the fields in place or as a `type`. An `interface` is refused ("Index signature … is missing"), because another
 * file could add fields to it that are not plain.
 */
type PlainFields = Readonly<Record<string, PlainValue>>;

/** One row of the event map. */
interface EventDescription<Payload extends PlainFields> {
  /** One English sentence for the documents: when the event is sent. */
  readonly meaning: string;
  /** Holds the payload's type for the compiler. It is never set: a description carries no payload. */
  readonly payload?: Payload;
}

/**
 * Refuses a row that does not name its fields. Without this check a forgotten payload type would mean "any fields".
 * The text in the first branch is what the compiler shows.
 */
type MeaningOf<Payload> = string extends keyof Payload
  ? "Name what the event carries: describeEvent<{ … }>(…)"
  : string;

/**
 * Builds one row of the event map. Exported for its test; the door does not offer it, because events are added here.
 *
 * @param meaning - When the event is sent, in one English sentence.
 * @returns The row, whose type also says what the event carries.
 *
 * @example
 * describeEvent<{ bookId: string }>("A book left the library");
 */
export function describeEvent<Payload extends PlainFields>(
  meaning: MeaningOf<Payload>,
): EventDescription<Payload> {
  return { meaning };
}

/**
 * The event map: one row per event, named `<thing>.<what happened>`.
 *
 * @remarks
 * An event says which thing changed and what happened to it. The rest is read from the stored record, so that a value
 * has one home and a listener never works with an old copy. A payload that has been released only gains optional
 * fields; any other change is a new event (`docs/PLAN.md` §5).
 */
export const EVENTS = {
  "book.added": describeEvent<{ bookId: string }>("A file was imported or downloaded"),
  "book.removed": describeEvent<{ bookId: string }>("A book left the library"),
  "book.finished": describeEvent<{ bookId: string }>("The last page or minute was reached"),
  "position.changed": describeEvent<{
    /** The edition whose place moved. The new `Locator` is in the place record of this edition. */
    editionId: string;
  }>("The reading or listening place moved"),
  "session.ended": describeEvent<{
    sessionId: string;
    editionId: string;
    /** Seconds, as the session record keeps them: minutes are only rounded after a whole day is summed. */
    activeSeconds: number;
  }>("A reading or listening session closed, with its active minutes"),
  "chapter.ended": describeEvent<{
    /** The edition it belongs to. Which chapter it was is left out: the hedgehog only reacts (`docs/SPEC.md` S-067). */
    editionId: string;
  }>("A chapter was finished, by reading or by listening"),
  "note.changed": describeEvent<{
    noteId: string;
    change: "added" | "edited" | "deleted";
  }>("A highlight, note or bookmark was added, edited or deleted"),
  "companion.grew": describeEvent<
    | {
        kind: "growth";
        /** The session that earned it: growth is one line per finished session. */
        sessionId: string;
      }
    /** Sent once per level; the level alone decides the gift, so the gift is not repeated here. */
    | { kind: "level"; level: number }
    /** Which find it is follows from how many came before it. */
    | { kind: "find" }
  >("Growth, a new level or its gift, or a find from the sea"),
  "pro.changed": describeEvent<{ change: "bought" | "restored" | "refunded" }>(
    "Pro was bought, restored or refunded",
  ),
  "job.changed": describeEvent<{
    jobId: string;
    change: "progressed" | "finished" | "failed";
  }>("A long job made progress, finished or failed"),
  "room.changed": describeEvent<{
    /** The permanent code of the item (`core.items`). */
    itemCode: string;
    /** The spot in the room where the item now stands; not a place in a book. */
    place: string;
  }>("A thing in the room was placed or moved"),
  "companion.renamed": describeEvent<{ name: string }>("The hedgehog got its name, or a new one"),
  "look.changed": describeEvent<{
    /** The chosen look, or "automatic" when it follows the day. A text, so that a new look changes no contract. */
    look: string;
  }>("The look of the app was changed, or set to follow the day"),
} as const satisfies Record<`${string}.${string}`, EventDescription<PlainFields>>;

/** Names one event. An unknown name does not compile. */
export type EventName = keyof typeof EVENTS;

/**
 * What the named event carries, read-only: one object reaches every listener.
 *
 * @example
 * const payload: EventPayload<"note.changed"> = { noteId: "n1", change: "added" };
 */
export type EventPayload<Name extends EventName> = Readonly<
  NonNullable<(typeof EVENTS)[Name]["payload"]>
>;

/**
 * Reacts to the named event, at once or in its own time.
 *
 * @remarks
 * A listener that writes to storage gives back a promise, and that promise can fail. Whoever calls a listener waits for
 * it or handles the failure: a fact that was not recorded cannot be recovered later.
 *
 * @example
 * const showLevel: ListenerOf<"companion.grew"> = (growth) => {
 *   if (growth.kind === "level") show(growth.level);
 * };
 */
export type ListenerOf<Name extends EventName> = (
  payload: EventPayload<Name>,
) => void | Promise<void>;
