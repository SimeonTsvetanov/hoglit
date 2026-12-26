// A worker for tests outside a browser: it follows the orders in the same thread. The real one runs in tests/e2e/shipped/comics.spec.ts.
import { createFollower } from "../follow-orders.ts";
import type { UnpackAnswer, UnpackOrder } from "../messages.ts";

/** Stands in the place of `Worker`: `vi.stubGlobal("Worker", InOneThread)`. */
export class InOneThread {
  /** How many have been started and not ended. */
  static running = 0;
  onmessage: ((message: { readonly data: UnpackAnswer }) => void) | undefined;
  readonly #follow = createFollower();
  #hasEnded = false;

  constructor() {
    InOneThread.running += 1;
  }

  postMessage(order: UnpackOrder): void {
    void this.#follow(order).then((data) => {
      if (!this.#hasEnded) this.onmessage?.({ data });
    });
  }

  terminate(): void {
    if (!this.#hasEnded) InOneThread.running -= 1;
    this.#hasEnded = true;
  }
}
