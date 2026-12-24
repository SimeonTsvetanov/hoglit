// What a module may do while the app runs: send its events, use its ports, find the engine for a file, and hear. The
// registry gives it out.
import type { BookFile } from "./book-file.ts";
import type { FileOpener } from "./book-opener.ts";
import type { EventName, EventPayload } from "./events.ts";
import type { ModuleId } from "./layers.ts";
import type { Port } from "./port.ts";
import type { Result } from "./result.ts";

/** Sends an event and returns before anyone hears it. Engine and platform code gets it as an argument. */
export type SendEvent = <Name extends EventName>(name: Name, payload: EventPayload<Name>) => void;

/**
 * All that a module gets from the shell. Each member throws for what the module's manifest does not name.
 *
 * @remarks
 * A function that sends or stores takes the context of its own module. `feature.library` may not send `book.added`, so it
 * calls `importBooks(context.contextOf("shell.import"), files)`.
 */
export interface ModuleContext {
  /** Sends an event that is in the manifest's `emits`. */
  readonly send: SendEvent;
  /** Returns the body of a port whose module is in the manifest's `needs`. */
  readonly bodyOf: <Body>(port: Port<Body>) => Body;
  /** Returns the context of a module that is in `needs`, to hand to that module's functions. */
  readonly contextOf: (id: ModuleId) => ModuleContext;
  /**
   * Finds the engine that knows a file by its content, and loads that one alone. For a module whose `needs` name
   * `shell.registry`.
   *
   * @returns The opener, or why there is none: `FORMAT_UNKNOWN` when no engine of this build knows the file, `FORMAT_OFF`
   * when the one that does is switched off, `ENGINE_NOT_LOADED`, or the failure of reading the file.
   * @throws Error, as a rejection, when two engines know the file. That is a mistake of ours, not of the file.
   */
  readonly openerOf: (file: BookFile) => Promise<Result<FileOpener>>;
}

/**
 * Reacts to the named event, at once or in its own time.
 *
 * @remarks
 * A listener that writes to storage gives back a promise, and that promise can fail. Whoever calls a listener waits for
 * it or handles the failure: a fact that was not recorded cannot be recovered later.
 *
 * @example
 * const keepFinish: ListenerOf<"book.finished"> = async ({ bookId }, { bodyOf }) => {
 *   await bodyOf(storagePort).add(FINISHED, bookId, { bookId });
 * };
 */
export type ListenerOf<Name extends EventName> = (
  payload: EventPayload<Name>,
  context: ModuleContext,
) => void | Promise<void>;
