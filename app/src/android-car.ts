// A car with Android Auto. A module says which recordings there are, and plays what somebody chooses there; Kotlin shows the list and
// brings the wishes: car/CarPlugin.kt.
import type { CarWishes, FollowCar } from "./shell/layers/index.ts";
import type { Registry } from "./shell/registry/index.ts";
import type { Words } from "./shell/words/index.ts";

/** What somebody wants to hear: one of the two. */
interface Wish {
  readonly bookId?: string;
  readonly words?: string;
}

/** The way to Kotlin that Capacitor puts into the page, as far as it is used here. */
export interface CarBridge {
  readonly nativePromise: (
    plugin: "Car",
    method: "offer" | "sorry",
    options: object,
  ) => Promise<unknown>;
  /** One call that is answered again and again, or with `null` when it failed. */
  readonly nativeCallback: (
    plugin: "Car",
    method: "follow",
    options: object,
    answer: (wish: Wish | null) => void,
  ) => void;
}

/** Lets the first module that plays recordings speak with the car, from now on. */
export async function followCar(
  bridge: CarBridge,
  registry: Registry,
  words: Words,
): Promise<void> {
  const call = (method: "offer" | "sorry", options: object): void => {
    bridge.nativePromise("Car", method, options).catch((cause: unknown) => {
      console.warn("The car was not told:", cause);
    });
  };
  for (const module of registry.running()) {
    const load = "slots" in module ? module.slots["app.car"] : undefined;
    const follow = (await load?.()) as FollowCar | undefined; // because `Feature` has checked the slot
    if (follow === undefined) continue;
    const wishes = follow({
      context: registry.contextOf(module.id),
      words,
      offer: (shelves) => {
        call("offer", { shelves });
      },
      sorry: (sentence) => {
        call("sorry", { sentence });
      },
    });
    bridge.nativeCallback("Car", "follow", {}, (wish) => {
      if (wish !== null) grant(wish, wishes);
    });
    return;
  }
}

function grant({ bookId, words = "" }: Wish, { play, find }: CarWishes): void {
  if (bookId === undefined) find(words);
  else play(bookId);
}
