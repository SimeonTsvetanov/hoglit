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

  /** Removes a record, also one that cannot be read. Removing one that is not there is fine. */
  readonly remove: (kind: RecordKind<unknown>, id: string) => Promise<Result<void>>;

  /** Adds a fact. When its id is already used the first fact stays, so repeating an interrupted add is safe. */
  readonly add: <Fields>(
    kind: FactKind<Fields>,
    id: string,
    fact: NoInfer<Fields>,
  ) => Promise<Result<void>>;
}

/** The storage port. A module that names `platform.storage` in its needs gets the body with `context.bodyOf`. */
export const storagePort: Port<StoragePort> = definePort("platform.storage");
