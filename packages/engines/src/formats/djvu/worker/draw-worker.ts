// The worker that draws pages, started by the opener: a large scan takes a while, and the app has to stay awake meanwhile.
import { followOrder } from "./follow-order.ts";
import type { DrawAnswer, DrawOrder } from "./messages.ts";

/** What a worker finds in the place of a window, as far as it is needed here. */
declare const self: {
  onmessage: (message: MessageEvent<DrawOrder>) => void;
  readonly postMessage: (answer: DrawAnswer, given: Transferable[]) => void;
};

/** One page after the other: two at once would need twice the memory, and the answers would change places. */
let queue = Promise.resolve();

self.onmessage = ({ data }) => {
  queue = queue.then(async () => {
    const answer = await followOrder(data);
    self.postMessage(answer, answer.ok ? [answer.value.buffer] : []);
  });
};
