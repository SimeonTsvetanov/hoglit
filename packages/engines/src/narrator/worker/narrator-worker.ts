// The worker of the voices, started by open-narrator.ts: a sentence takes a second or more, and the page has to turn meanwhile.
import { createFollower } from "./follow-orders.ts";
import type { NarratorAnswer, NarratorOrder } from "./messages.ts";
import { openNetworks } from "./networks.ts";

/** What a worker finds in the place of a window, as far as it is needed here. */
declare const self: {
  onmessage: (message: MessageEvent<NarratorOrder>) => Promise<void>;
  readonly postMessage: (answer: NarratorAnswer, given: Transferable[]) => void;
};

const follow = createFollower(openNetworks);

self.onmessage = async ({ data }) => {
  const answer = await follow(data);
  const { wave } = answer.ok ? answer.value : {};
  self.postMessage(answer, wave === undefined ? [] : [wave]);
};
