// The second port of the storage: the only one that can delete a fact. It stands apart from `StoragePort`, which every
// module may ask for, so that lint can refuse it to all but one file (scripts/lint/deletion-of-facts.js): the one behind
// "Delete my reading history".
import {
  definePort,
  type FactKind,
  type Port,
  type RecordKind,
  type Result,
} from "@app/core/contracts";
import type { CarrierPort } from "./carrier-port.ts";
import type { NewRecord, RecordList, StoragePort } from "./port.ts";

/** Everything that is stored, as it all is at one moment. */
export interface StorageView {
  /** Lists a kind like `list` of the storage port, but at once: nothing may wait here. */
  readonly list: <Fields>(kind: RecordKind<Fields> | FactKind<Fields>) => RecordList<Fields>;
}

/** Records or facts of one kind that go. */
export interface ErasedRecords {
  readonly kind: RecordKind<unknown> | FactKind<unknown>;
  /** An id that nothing has is fine. */
  readonly ids: readonly string[];
}

/** What {@link EraserPort.erase} does. */
export interface Erasure<Fields> {
  readonly gone: readonly ErasedRecords[];
  /** What is written in the same step, such as the sum of what goes. It wins over `gone` when both name the same record. */
  readonly stays?: (NewRecord<Fields> & { readonly kind: RecordKind<Fields> }) | undefined;
}

/** Deletes records and facts for good. */
export interface EraserPort {
  /**
   * Looks at everything, deletes what `choose` names and writes what stays of it: all in one uninterrupted step. Whenever
   * the app ends, all of it is done or nothing.
   *
   * @remarks
   * `choose` answers at once, without waiting. It also hears of what cannot be read, and may delete that as well.
   *
   * What stays is written over a damaged record: nobody can read that one any more, and it must not hold up what the reader
   * wants gone. Over a record of a newer version it is not: the call then answers `RECORD_NEWER`, and nothing is deleted.
   * A mistake of the caller rejects, as with the storage port, and deletes nothing either.
   *
   * @example
   * await eraser.erase(({ list }) => ({
   *   gone: [{ kind: SESSION, ids: list(SESSION).records.map(({ id }) => id) }],
   * }));
   */
  readonly erase: <Fields>(choose: (kept: StorageView) => Erasure<Fields>) => Promise<Result<void>>;
}

/** The port that deletes facts. Whoever may ask for it is named in scripts/lint/deletion-of-facts.js. */
export const eraserPort: Port<EraserPort> = definePort("platform.storage");

/** What every body of the storage fulfils: the three ports over one device. A composition root binds it to each. */
export type StorageBody = StoragePort & EraserPort & CarrierPort;
