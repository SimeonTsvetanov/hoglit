// The event bus: carries one event to every module that hears it, in the background and in order.
import type {
  EventName,
  EventPayload,
  HeardEvents,
  ListenerOf,
  LoadPart,
  ModuleContext,
  ModuleId,
  SendEvent,
} from "@app/core/contracts";

/** What the bus reads from a manifest. */
interface HearingModule {
  readonly id: ModuleId;
  readonly hears: HeardEvents;
}

interface BusOptions {
  /** Returns the modules that are on. Asked once for each event, when it is sent: that fixes who hears it. */
  readonly running: () => readonly HearingModule[];
  /** Returns the context that a module's listeners get. */
  readonly contextOf: (id: ModuleId) => ModuleContext;
}

/** One event on its way to one module. */
interface Delivery<Name extends EventName> {
  readonly id: ModuleId;
  readonly name: Name;
  readonly payload: EventPayload<Name>;
  readonly loadListener: LoadPart<ListenerOf<Name>>;
}

/**
 * Creates an event bus and returns the function that sends an event through it.
 *
 * @remarks
 * Platform, engine and shell modules hear an event first, and features after all of those have finished: a fact is
 * recorded before a feature shows it. Each module hears one event at a time, in the order sent, so a slow feature delays
 * only itself. A listener that does not load, throws or rejects is reported with `console.error` and stops nobody.
 */
export function createEventBus({ running, contextOf }: BusOptions): SendEvent {
  const enqueue = createQueues();
  return (name, payload) => {
    const deliveries = running().flatMap(({ id, hears }) => {
      const loadListener = hears[name];
      return loadListener === undefined ? [] : [{ id, name, payload, loadListener }];
    });
    const recorded = Promise.all(
      deliveries
        .filter(({ id }) => !isFeature(id))
        .map((delivery) => enqueue(delivery.id, () => deliver(delivery, contextOf))),
    );
    for (const delivery of deliveries.filter(({ id }) => isFeature(id))) {
      void enqueue(delivery.id, () => deliver(delivery, contextOf), recorded);
    }
  };
}

function isFeature(id: ModuleId): boolean {
  return id.startsWith("feature.");
}

/**
 * Gives every module a queue of its own. The returned function adds work to one and resolves when that work is done.
 *
 * Work starts when the module's earlier work and `after` are done, and never before the function has returned. It may not
 * reject: that would stop the queue.
 */
function createQueues(): (
  id: ModuleId,
  work: () => Promise<void>,
  after?: Promise<unknown>,
) => Promise<void> {
  const lastWork = new Map<ModuleId, Promise<void>>();
  return (id, work, after) => {
    const done = Promise.all([lastWork.get(id), after]).then(work);
    lastWork.set(id, done);
    return done;
  };
}

/** Lets one module hear one event. Never rejects: the failure of a listener is reported here and ends here. */
async function deliver<Name extends EventName>(
  { id, name, payload, loadListener }: Delivery<Name>,
  contextOf: BusOptions["contextOf"],
): Promise<void> {
  try {
    // Asked for each event and not kept: `import()` remembers what it has loaded, and a failed load gets another try.
    const listener = await loadListener();
    await listener(payload, contextOf(id));
  } catch (cause: unknown) {
    console.error(
      `${id} could not hear "${name}": its listener did not load, or it failed. ` +
        `The cause follows; repair the listener that the manifest of ${id} names under "hears".`,
      cause,
    );
  }
}
