// Where the switches stand while the app runs: which modules are on now, and the reader's own switches moving.
// What a position means is decided in switches.ts.
import type { ModuleId } from "@app/core/contracts";
import type { AppModule } from "./app-module.ts";
import type { Registry, RegistryOptions } from "./registry.ts";
import { hasSwitch, type SwitchStates, switchedOffBy } from "./switches.ts";

/** The part of the registry that knows which modules are on. */
type LiveSwitches = Pick<Registry, "running" | "offBy" | "setPersonal" | "subscribe">;

/** Holds the switches from their positions at the start. The caller's set of personal switches is copied, not changed. */
export function createLiveSwitches({
  modules,
  savePersonal,
  dormant,
  hasPro,
  personalOff: offAtStart,
}: Omit<RegistryOptions, "bodies">): LiveSwitches {
  const personalOff = new Set(offAtStart);
  const states: SwitchStates = { dormant, hasPro, personalOff };
  const moduleById = new Map<ModuleId, AppModule>(modules.map((module) => [module.id, module]));
  const offBy: Registry["offBy"] = (id) => switchedOffBy(moduleById.get(id), states);
  const findRunning = () => modules.filter(({ id }) => offBy(id) === undefined);
  const subscribers = createSubscribers();
  const inTurn = createTurns();
  let running = findRunning();

  function movePersonal(id: ModuleId, isOn: boolean): void {
    const wasOn = !personalOff.has(id);
    if (isOn === wasOn) return;
    if (isOn) personalOff.delete(id);
    else personalOff.add(id);
    running = findRunning();
    subscribers.callAll();
  }

  return {
    running: () => running,
    offBy,
    // `async` turns the throw into a rejection. Everything before the save still happens at once.
    setPersonal: async (id, isOn) => {
      const module = moduleById.get(id);
      if (module === undefined || !hasSwitch(module, "personal")) {
        throw new Error(
          `${id} has no personal switch in this build. ` +
            `Show a switch only for a module whose "switchedOff.by" names "personal".`,
        );
      }
      movePersonal(id, isOn);
      // Also when it stood there already: an earlier save may have failed, and the reader tries again.
      // The position is asked for when the save begins: a subscriber, or the reader, may have moved the switch since.
      return inTurn(() => savePersonal(id, !personalOff.has(id)));
    },
    subscribe: subscribers.add,
  };
}

/** Runs one save at a time, in the order asked for, so that the reader's last move is also the last one stored. */
function createTurns(): <Answer>(save: () => Promise<Answer>) => Promise<Answer> {
  let last: Promise<unknown> = Promise.resolve();
  return (save) => {
    const answer = last.then(save);
    // Whoever asked for a save gets its rejection. The next save only waits for the end, whatever it was.
    last = answer.catch(() => undefined);
    return answer;
  };
}

/** Keeps who wants to know that a switch has moved. */
function createSubscribers(): {
  readonly add: Registry["subscribe"];
  readonly callAll: () => void;
} {
  // Each call of `add` gets an object of its own, so the same function added twice is also removed one at a time.
  const subscribers = new Set<{ readonly onChange: () => void }>();
  return {
    add: (onChange) => {
      const subscriber = { onChange };
      subscribers.add(subscriber);
      return () => {
        subscribers.delete(subscriber);
      };
    },
    callAll: () => {
      // A copy: a Set also visits what is added during the loop, so one that subscribes again whenever it is called
      // would never let the loop end. The copy still holds one that another has just ended, so that is asked for.
      for (const subscriber of [...subscribers]) {
        if (!subscribers.has(subscriber)) continue;
        try {
          subscriber.onChange();
        } catch (cause: unknown) {
          // Reported and not thrown: the other subscribers have to know too, and the reader's choice still has to be saved.
          console.error(
            "A function given to the registry's subscribe failed when a switch moved. The cause follows; repair that function.",
            cause,
          );
        }
      }
    },
  };
}
