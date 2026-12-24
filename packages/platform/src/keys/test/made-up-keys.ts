// A device with two keys, made up for a test. It stands for a real body where there is no browser.
import type { KeysPort, TurnKey } from "../port.ts";
import type { KeysBench } from "./kit.ts";

/** What a body can do wrong, for the test of the kit. */
export type Fault = "loses the way" | "repeats a held key" | "never ends";

/** Creates a body that keeps every promise of the kit, but for its fault. */
export function createMadeUpKeys(fault?: Fault): KeysBench {
  const listeners = new Set<{ readonly onTurn: TurnKey }>();
  const body: KeysPort = {
    listen: (onTurn) => {
      const listener = { onTurn };
      listeners.add(listener);
      return () => {
        if (fault !== "never ends") listeners.delete(listener);
      };
    },
  };
  const tell: TurnKey = (way) => {
    for (const { onTurn } of listeners) onTurn(fault === "loses the way" ? "forward" : way);
  };
  return {
    body,
    press: (way) => {
      tell(way);
      return Promise.resolve();
    },
    hold: (way) => {
      tell(way);
      if (fault === "repeats a held key") tell(way);
      return Promise.resolve();
    },
  };
}
