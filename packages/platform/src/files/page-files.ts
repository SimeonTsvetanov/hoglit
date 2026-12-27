// What every body has whose app is a page: the file window, the drops, and the list of who gets what.
import type { Delivery, FilesPort } from "./port.ts";
import { createReceivers } from "./receivers.ts";
import { takeDrops } from "./web-drop.ts";
import { createWebPick } from "./web-pick.ts";
import { saveByDownload, shareWithBrowser, translateInBrowser } from "./web-save.ts";

/** A port that knows nothing of other apps yet, and the way in for whoever does. */
export interface PageFiles {
  readonly port: FilesPort;
  readonly deliver: (delivery: Delivery) => void;
}

/**
 * Takes the drops of this window from now on. The page has to have its `body` by then.
 *
 * @param accept - The kinds of files that the file window offers. Empty: all of them.
 */
export function createPageFiles(accept: string): PageFiles {
  const receivers = createReceivers();
  takeDrops(receivers);
  return {
    port: {
      pick: createWebPick(accept),
      save: saveByDownload,
      ...shareWithBrowser(),
      translateText: translateInBrowser,
      receiveWith: receivers.add,
      handOver: (given) => {
        receivers.deliver({ way: "pick", ...given });
      },
    },
    deliver: receivers.deliver,
  };
}
