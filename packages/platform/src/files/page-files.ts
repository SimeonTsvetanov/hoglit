// What every body has whose app is a page: the file window, the drops, and the list of who gets what.
import type { Delivery, FilesPort } from "./port.ts";
import { createReceivers } from "./receivers.ts";
import { takeDrops } from "./web-drop.ts";
import { createWebPick } from "./web-pick.ts";

/** A port that knows nothing of other apps yet, and the way in for whoever does. */
export interface PageFiles {
  readonly port: FilesPort;
  readonly deliver: (delivery: Delivery) => void;
}

/** Takes the drops of this window from now on. The page has to have its `body` by then. */
export function createPageFiles(): PageFiles {
  const receivers = createReceivers();
  takeDrops(receivers);
  return {
    port: {
      pick: createWebPick(),
      receiveWith: receivers.add,
      handOver: (files, done) => {
        receivers.deliver({ way: "pick", files, refused: [], done });
      },
    },
    deliver: receivers.deliver,
  };
}
