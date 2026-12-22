// What a module may do while the app runs: send its events, use its ports, and hear. The registry gives it out.
import type { EventName, EventPayload } from "./events.ts";
import type { ModuleId } from "./layers.ts";
import type { Port } from "./port.ts";

/** Sends an event and returns before anyone hears it. Engine and platform code gets it as an argument. */
export type SendEvent = <Name extends EventName>(name: Name, payload: EventPayload<Name>) => void;

/**
 * All that a module gets from the shell. Each member throws for what the module's manifest does not name.
 *
 * @remarks
 * A function that sends or stores takes the context of its own module. `feature.library` may not send `book.added`, so it
 * calls `importBook(context.contextOf("shell.import"), file)`.
 */
export interface ModuleContext {
  /** Sends an event that is in the manifest's `emits`. */
  readonly send: SendEvent;
  /** Returns the body of a port whose module is in the manifest's `needs`. */
  readonly bodyOf: <Body>(port: Port<Body>) => Body;
  /** Returns the context of a module that is in `needs`, to hand to that module's functions. */
  readonly contextOf: (id: ModuleId) => ModuleContext;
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
