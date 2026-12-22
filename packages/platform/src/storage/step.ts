// The form of a storage step: how records that an older version of the app wrote become records of today.
import type { StoredRecord } from "@app/core/contracts";

/** A record as it was stored, perhaps by an older version of the app. */
export type RawRecord = StoredRecord & Readonly<Record<string, unknown>>;

/** One move of the storage to its next version, one file each under `steps/`. Never edited after release. */
export interface StorageStep {
  /** 1, 2, 3 … without a gap. */
  readonly number: number;
  /** The kinds that begin with this step: the name of the kind and its `keeps`. */
  readonly creates: Readonly<Record<string, "latest" | "all">>;
  /**
   * By the name of a kind: returns the fields to set in one record. A field returned as `undefined` is removed, and the
   * fields that are not returned stay. The storage sets `id` and `version`.
   */
  readonly changes: Readonly<Record<string, (old: RawRecord) => Readonly<Record<string, unknown>>>>;
}

/** What a storage held, by the name of the kind. Each step has one beside it as a JSON file, which its test opens. */
export type SavedCopy = Readonly<Record<string, readonly RawRecord[]>>;
