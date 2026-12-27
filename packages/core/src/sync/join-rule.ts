// The form of a rule: what becomes of one record when another version of it comes from somewhere else.
import type { FactKind, RecordKind, Stored } from "../contracts/index.ts";
import type { NameOfBook } from "../sessions/index.ts";

/** Two versions of one record meet. */
export interface Meeting<Fields> {
  /** The record on this device; `undefined` when there is none. */
  readonly here: Stored<Fields> | undefined;
  readonly coming: Stored<Fields>;
  /** Everything as it is by now, with what has come in before this record. */
  readonly list: <Other>(kind: RecordKind<Other> | FactKind<Other>) => {
    readonly records: readonly Stored<Other>[];
  };
  /**
   * Tells whether a record on this device is another one than when both sides last agreed. With a server that is a question of
   * its mark. A backup never agreed with anybody, so there the answer is always yes.
   */
  readonly isChanged: <Other>(
    kind: RecordKind<Other> | FactKind<Other>,
    record: Stored<Other>,
  ) => boolean;
}

/** Chooses the fields to store, or `undefined` to leave the device as it is. Nobody asks it about a fact: the first one of an id stays. */
export type Join<Fields> = (meeting: Meeting<Fields>) => Fields | undefined;

/** What a kind needs to go from one device to another. */
export interface JoinRule<Fields> {
  readonly kind: RecordKind<Fields> | FactKind<Fields>;
  readonly join: Join<Fields>;
  /** Takes out what never leaves the device, such as the words of a book. Everything leaves it when there is no such function. */
  readonly strip?: ((record: Stored<Fields>) => Stored<Fields>) | undefined;
  /** Puts another name for every book into a record that names one. On the way to the server that is a random number. */
  readonly renameBooks?:
    ((record: Stored<Fields>, nameOf: NameOfBook) => Stored<Fields>) | undefined;
  /**
   * Chooses which records of the kind belong to the profile. The others never leave the device, except in a backup. All belong to it when
   * there is no such function.
   */
  readonly isOfProfile?: ((record: Stored<Fields>) => boolean) | undefined;
  /** It tells which books somebody has, so the server keeps it only for a reader who has said yes: `BOOK_LIST_CHOICE`. */
  readonly isBookList?: true | undefined;
}
