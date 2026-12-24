// What the kit of the stored files is given to work with, and the form of its checks.
import type { Bytes, KitCheck } from "@app/core/contracts";
import { deviceError } from "../../test/bench.ts";
import type { StoredFilesPort } from "../port.ts";

/** How a device can refuse to write: as a full disk with an error, as one without a word, and for any other reason. */
export type Refusal = "full" | "fullWithoutError" | "blocked";

/** What the test of a body offers the kit: one device, empty at first. */
export interface StoredFilesBench {
  /** Opens the body. Opened again, it is the app after a restart or in a second window. */
  readonly open: () => StoredFilesPort;
  /** Every body opened after this takes the first piece of a file and refuses the second in this way. */
  readonly refuseSecondPieces: (how: Refusal) => void;
  /** Leaves the beginning of a file behind, as if the app had been closed while it was copying. */
  readonly leaveUnfinished: (beginning: Bytes) => Promise<void>;
  /** Decides what the browser answers when it is asked to keep everything. */
  readonly answerPersistence: (answer: boolean) => void;
  /** Lists every name used on the device, as paths from its root. */
  readonly names: () => Promise<readonly string[]>;
}

/** Makes the error with which a device refuses. */
export function refusalError(how: Exclude<Refusal, "fullWithoutError">): Error {
  return deviceError(how === "full" ? "STORAGE_FULL" : "STORAGE_BLOCKED");
}

/** One promise of a body for files. */
export type StoredFilesCheck = KitCheck<StoredFilesBench>;

/**
 * Writes down one promise. A function and not a plain object, so that the types of `run` are known.
 *
 * @param promise - One English sentence without its subject, which is always the body.
 * @param run - Rejects when the body on the bench breaks the promise.
 */
export function filesCheck(
  promise: string,
  run: (bench: StoredFilesBench) => Promise<void>,
): StoredFilesCheck {
  return { promise, run };
}
