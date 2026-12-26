// How work reports a failure that is expected, such as a full disk, without throwing.
import type {
  ErrorCodeWithValues,
  PlainErrorCode,
  SentenceValues,
  VALUES_IN_WORDS,
} from "./errors.ts";

/** What every failure can carry. */
interface FailureCause {
  /** For whoever looks for the bug: the error that was caught, or what the check found. Never shown to the reader. */
  readonly cause?: unknown;
}

/** A failure whose words say all there is to say. */
interface PlainFailure extends FailureCause {
  /** For the reader: the code leads to a sentence and a next step. */
  readonly code: PlainErrorCode;
}

/** A failure whose words have a place for something else, such as the name of a file. */
interface FailureWithValues<Code extends ErrorCodeWithValues> extends FailureCause {
  readonly code: Code;
  readonly values: Pick<SentenceValues, (typeof VALUES_IN_WORDS)[Code][number]>;
}

/**
 * Why expected work failed.
 *
 * @example
 * const failure: Failure = { code: "FORMAT_NOT_TAKEN", values: { format: "DjVu" } };
 */
export type Failure =
  PlainFailure | { [Code in ErrorCodeWithValues]: FailureWithValues<Code> }[ErrorCodeWithValues];

/**
 * The outcome of work that can fail for a reason the reader may meet. A bug is thrown, never returned.
 *
 * @example
 * const found = await storage.read(PLACE, editionId);
 * if (!found.ok) return showFailure(found.error);
 * openAt(found.value);
 */
export type Result<Value> =
  { readonly ok: true; readonly value: Value } | { readonly ok: false; readonly error: Failure };
