// The worker that unpacks, started by open-packed.ts: a large page takes a while, and the app has to stay awake meanwhile.
import { createFollower } from "./follow-orders.ts";
import type { UnpackAnswer, UnpackOrder } from "./messages.ts";

/** What a worker finds in the place of a window, as far as it is needed here. */
declare const self: {
  onmessage: (message: MessageEvent<UnpackOrder>) => Promise<void>;
  readonly postMessage: (answer: UnpackAnswer, given: Transferable[]) => void;
};

const follow = createFollower();

self.onmessage = async ({ data }) => {
  const answer = await follow(data);
  const { bytes } = answer.ok ? answer.value : {};
  self.postMessage(answer, bytes === undefined ? [] : [bytes.buffer]);
};
