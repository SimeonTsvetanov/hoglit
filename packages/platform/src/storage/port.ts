// The port of platform.storage: what every body can do with records and facts, whatever keeps them.
import {
  definePort,
  type FactKind,
  type Failure,
  type Port,
  type RecordKind,
  type Result,
  type Stored,
} from "@app/core/contracts";

/** A record that is kept but cannot be shown. The reader is told, never left with a shorter list. */
export interface UnreadRecord {
  readonly id: string;
  readonly error: Failure;
}

/** What to store, and the id to store it under. */
export interface NewRecord<Fields> {
  readonly id: string;
  readonly fields: Fields;
}

/** What a record becomes in {@link StoragePort.turnInto}. */
export interface Successors<Fields, FactFields> {
  /** The record that goes on: under the same id its next form, under a new id the one after it. Without it none is left. */
  readonly record?: NewRecord<Fields> | undefined;
  readonly factKind: FactKind<FactFields>;
  /** The facts that are added. As with `add`, the first one of an id stays. */
  readonly facts: readonly NewRecord<FactFields>[];
}

/** The hold of one window on one record, given out by {@link StoragePort.claim}. */
export interface Claim {
  /** Lets go. Resolves when another window can have the record; a second call does nothing more. */
  readonly release: () => Promise<void>;
}

/** All records of one kind, in no promised order. One bad record hides no other. */
export interface RecordList<Fields> {
  readonly records: readonly Stored<Fields>[];
  readonly unread: readonly UnreadRecord[];
}

/**
 * Keeps records and facts on the device. Nothing here changes or deletes a fact.
 *
 * @remarks
 * A stored record that is older than its kind passes through the later storage steps each time it is read, and is stored
 * in the new form when `change` next writes it. Facts are never rewritten.
 *
 * What the reader can meet is a failed `Result`. A mistake of the caller rejects: a kind that no step creates or that
 * disagrees with its steps, fields that fail the kind's check, a field that neither the kind nor the stored record knows.
 */
export interface StoragePort {
  /** Reads one record or fact. The value is `undefined` when none has this id. */
  readonly read: <Fields>(
    kind: RecordKind<Fields> | FactKind<Fields>,
    id: string,
  ) => Promise<Result<Stored<Fields> | undefined>>;

  /** Reads every record or fact of a kind. */
  readonly list: <Fields>(
    kind: RecordKind<Fields> | FactKind<Fields>,
  ) => Promise<Result<RecordList<Fields>>>;

  /**
   * Writes a record, new or old, in one uninterrupted step: two flows that read and then write would lose a change.
   *
   * @remarks
   * `next` gets the stored record and returns all fields of the kind, without waiting: a database ends the step as soon
   * as someone waits. Stored fields that the kind does not know are put back; inside a nested object the caller keeps
   * them by spreading it. On a damaged or a newer record it fails before `next` is called, and nothing is written.
   */
  readonly change: <Fields>(
    kind: RecordKind<Fields>,
    id: string,
    next: (before: Stored<Fields> | undefined) => NoInfer<Fields>,
  ) => Promise<Result<void>>;

  /**
   * Removes a record, also one that cannot be read. Removing one that is not there is fine.
   *
   * It can still be asked for while the page is being left (`pagehide`). `change` cannot: it reads first, and no answer comes
   * to a page that is gone.
   */
  readonly remove: (kind: RecordKind<unknown>, id: string) => Promise<Result<void>>;

  /** Adds a fact. When its id is already used the first fact stays, so repeating an interrupted add is safe. */
  readonly add: <Fields>(
    kind: FactKind<Fields>,
    id: string,
    fact: NoInfer<Fields>,
  ) => Promise<Result<void>>;

  /**
   * Turns a record into its next form, into facts or into both, in one uninterrupted step, and only while it is still
   * stored. For a record that another window may remove meanwhile: with two steps it would come back.
   *
   * @remarks
   * Stored fields that the kind of the record does not know go along to whatever has its id: its next form, or the fact
   * that it becomes.
   *
   * @returns `"gone"` when the record is not stored any more; then nothing was written. A damaged or a newer record is a
   * failure, and stays as it is.
   *
   * @example
   * // A session that has ended: its open form becomes the fact.
   * await storage.turnInto(OPEN_SESSION, id, { factKind: SESSION, facts: [{ id, fields }] });
   */
  readonly turnInto: <Fields, FactFields>(
    kind: RecordKind<Fields>,
    id: string,
    into: Successors<NoInfer<Fields>, FactFields>,
  ) => Promise<Result<"done" | "gone">>;

  /**
   * Takes a record for this window, until it is released or the window is gone, however it went. The record need not be
   * stored yet. It keeps nobody from reading or writing: windows that work on such a record ask for it first.
   *
   * @returns `undefined` when somebody has it already, also when that is this window.
   */
  readonly claim: (kind: RecordKind<unknown>, id: string) => Promise<Result<Claim | undefined>>;
}

/** The storage port. A module that names `platform.storage` in its needs gets the body with `context.bodyOf`. */
export const storagePort: Port<StoragePort> = definePort("platform.storage");
