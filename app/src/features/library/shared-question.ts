// What has come from another app or a website, until the reader has said whether it may stand on the shelf. Any page on the web
// can send a file to an installed app without a tap, and nothing tells such a file from one that the reader has shared.
import { createSubscribers } from "@app/core/contracts";
import type { Delivery } from "@app/platform/files";
import { useSyncExternalStore } from "react";
import { openScreen } from "../../shell/layers/index.ts";

/** The question about one delivery. It stays after its answer, because its alert is still closing then. */
interface SharedQuestion {
  readonly files: Delivery["files"];
  /** Only the first answer counts. After a no the files are forgotten. */
  readonly answer: (isWanted: boolean) => void;
}

let question: SharedQuestion | undefined;

const subscribers = createSubscribers((cause) => {
  console.error("A function given to subscribe of the question failed. Repair it:", cause);
});

/**
 * Asks whether what has come may stand on the shelf.
 *
 * @param add - Called when the answer is yes.
 */
export function askAboutShared({ files, done }: Delivery, add: () => void): void {
  let isAnswered = false;
  question = {
    files,
    answer: (isWanted) => {
      if (isAnswered) return;
      isAnswered = true;
      if (isWanted) add();
      else done?.();
    },
  };
  subscribers.callAll();
  openScreen("alert.add-shared");
}

/** Returns the question that was asked last, and draws the component again when there is a new one. */
export function useSharedQuestion(): SharedQuestion | undefined {
  return useSyncExternalStore(subscribers.add, () => question);
}
