// What the kit of platform.files needs from whoever tries a body: a reader's hands, played.
import type { KitCheck } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import type { Delivery, FilesPort, GivenFile } from "../port.ts";

/** A file as a test describes it. */
export interface HeldFile {
  readonly kind: "file";
  readonly name: string;
  readonly text: string;
}

/** Something that a reader can hold over the window. */
export type HeldThing =
  | HeldFile
  | { readonly kind: "folder"; readonly name: string }
  | { readonly kind: "link" | "text" | "picture" };

/** One body with a window of its own, and what a reader can do there. Every call resolves when it has happened. */
export interface FilesBench {
  readonly body: FilesPort;
  /** Runs `act` as the answer to a tap: a browser opens its file window for nothing less. */
  readonly tap: (act: () => void) => Promise<void>;
  /** Chooses these in the open file window, or closes it when there are none. */
  readonly choose: (files: readonly HeldFile[]) => Promise<void>;
  /** Holds these over one place of the window after another. */
  readonly hold: (things: readonly HeldThing[]) => Promise<void>;
  /** Takes away what is held. */
  readonly takeAway: () => Promise<void>;
  /** Holds these over the window and lets go. Resolves to `true` when the window was kept from opening them itself. */
  readonly drop: (things: readonly HeldThing[]) => Promise<boolean>;
  /** From now on no file that was given can be read, as if all were deleted. */
  readonly loseFiles: () => Promise<void>;
}

/** One promise of this kit. */
export type FilesCheck = KitCheck<FilesBench>;

/**
 * Writes down one promise. A function and not a plain object, because lint asks for written types on a function inside an
 * exported object.
 *
 * @param promise - One English sentence without its subject, which is always the body.
 * @param run - Rejects when the body on the bench breaks the promise.
 */
export function filesCheck(promise: string, run: (bench: FilesBench) => Promise<void>): FilesCheck {
  return { promise, run };
}

/** A small book for the checks. */
export const WALDEN: HeldFile = { kind: "file", name: "walden.epub", text: "I went to the woods" };
/** Another one, with letters of two bytes in its name and its text. */
export const SEA: HeldFile = { kind: "file", name: "Морето.epub", text: "Морето беше тихо" };

const PATIENCE_MS = 2_000;

/**
 * Waits for an answer, for at most two seconds: a body that never gives one is a likely mistake, and has to fail its check.
 *
 * @param what - What is waited for, as the beginning of the error message.
 */
export async function awaitSoon<Value>(answer: Promise<Value>, what: string): Promise<Value> {
  const late = Promise.withResolvers<never>();
  const timer = setTimeout(() => {
    late.reject(new Error(`${what} never came.`));
  }, PATIENCE_MS);
  try {
    return await Promise.race([answer, late.promise]);
  } finally {
    clearTimeout(timer);
  }
}

/** Reads the whole of a small file as text. */
async function readText(file: GivenFile): Promise<string> {
  return new TextDecoder().decode(valueOf(await file.read(0, file.size), file.name));
}

/** Returns what the files hold, in the form in which a test describes them. */
export function describeFiles(files: readonly GivenFile[]): Promise<readonly HeldFile[]> {
  return Promise.all(
    files.map(async (file) => ({
      kind: "file" as const,
      name: file.name,
      text: await readText(file),
    })),
  );
}

/** Everything one receiver has heard, in its order. */
export interface Heard {
  readonly deliveries: Delivery[];
  readonly hovers: boolean[];
  /** Ends the receiver. */
  readonly stop: () => void;
}

/** Adds a receiver that writes down what it hears. */
export function listenTo(body: FilesPort): Heard {
  const deliveries: Delivery[] = [];
  const hovers: boolean[] = [];
  const stop = body.receiveWith({
    receive: (delivery) => deliveries.push(delivery),
    hover: (isOver) => hovers.push(isOver),
  });
  return { deliveries, hovers, stop };
}
