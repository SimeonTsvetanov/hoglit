// The import that the reader is waiting for, for whoever shows it beside the shelf. One screen brings the books and tells of them
// here; another module can draw them on their way without knowing that screen.
import { createSubscribers } from "@app/core/contracts";
import { useSyncExternalStore } from "react";
import type { ImportProgress } from "./import-books.ts";

/** Where the import stands. */
export type UnderWay =
  | { readonly state: "none" }
  | {
      readonly state: "coming";
      /** Missing until the first book is begun. */
      readonly progress: ImportProgress | undefined;
      /** Nobody has asked for it at this moment, as for what is new in the folder at a start: it may be told, but not in the way. */
      readonly isUnasked: boolean;
    }
  | {
      readonly state: "over";
      /** How many books are new. None when all were refused or there already. */
      readonly addedCount: number;
    };

let underWay: UnderWay = { state: "none" };

const subscribers = createSubscribers((cause) => {
  console.error("A function given to subscribe of the import failed. Repair it:", cause);
});

/** Says where the import stands. Only for the screen that brings the books. */
export function tellUnderWay(next: UnderWay): void {
  underWay = next;
  subscribers.callAll();
}

/** Returns where the import stands, and draws the component again when that changes. */
export function useUnderWay(): UnderWay {
  return useSyncExternalStore(subscribers.add, () => underWay);
}
