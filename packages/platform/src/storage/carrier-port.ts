// The third port of the storage: records leave the device and come back, as a backup does it. It stands apart from
// `StoragePort`, because only here records keep the form in which they are stored, and facts come from outside.
import {
  definePort,
  type FactKind,
  type Port,
  type RecordKind,
  type Result,
  type Stored,
  type StoredRecord,
} from "@app/core/contracts";
import type { StorageView } from "./eraser-port.ts";

/** The records of one kind that come in, and what becomes of one that is there already. */
export interface IncomingRecords<Fields> {
  readonly kind: RecordKind<Fields> | FactKind<Fields>;
  /** In the form in which some version of the app has stored them. Nothing about them is certain: they come out of a file. */
  readonly records: readonly unknown[];
  /**
   * Chooses the fields to store, or `undefined` to leave what is on the device as it is. It is not asked for facts, of which the
   * first one of an id stays.
   *
   * @param here - The record on the device; `undefined` when there is none, or one that is damaged.
   * @param kept - Everything as it is by now: with the records of the kinds that stand before this one in the list.
   */
  readonly choose: (
    here: Stored<Fields> | undefined,
    coming: Stored<Fields>,
    kept: StorageView,
  ) => Fields | undefined;
}

/** What came in. */
export interface BroughtIn {
  /** How many of the records could not be read and were left out. */
  readonly damaged: number;
}

/** Takes records out as they are stored, and brings them in again. */
export interface CarrierPort {
  /**
   * Copies every record of the kinds, all as they were at one moment, by the name of the kind. Each keeps its version and all its
   * fields, also those that this version of the app does not know, and so does one that this version cannot read.
   */
  readonly copyOut: (
    kinds: readonly (RecordKind<unknown> | FactKind<unknown>)[],
  ) => Promise<Result<ReadonlyMap<string, readonly StoredRecord[]>>>;

  /**
   * Brings records in: in one uninterrupted step, all of them or none.
   *
   * @remarks
   * An older record passes through the later storage steps. One of a newer version is stored untouched where nothing is, and leaves
   * alone what is there. On the device a newer record is never overwritten, and a damaged one is.
   */
  readonly bringIn: (incoming: readonly IncomingRecords<object>[]) => Promise<Result<BroughtIn>>;
}

/** The port that copies records out and in. */
export const carrierPort: Port<CarrierPort> = definePort("platform.storage");

/**
 * Puts the records of one kind among those of others, which have other fields. The compiler cannot see that `choose` only ever
 * gets records of its own kind.
 */
export function incoming<Fields>(records: IncomingRecords<Fields>): IncomingRecords<object> {
  return records as unknown as IncomingRecords<object>; // because `bringIn` opens every record with the `kind` beside its `choose`
}
