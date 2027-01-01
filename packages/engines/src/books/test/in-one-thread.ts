// A worker for tests outside a browser: it follows the orders in the same thread. The real ones run in tests/e2e/shipped/.

/** What stands in the place of `Worker`. */
export interface WorkerStandIn {
  new (): object;
  /** How many have been started and not ended. */
  running: number;
}

/**
 * Makes a class for `vi.stubGlobal("Worker", …)`.
 *
 * @param createFollower - Makes what a new worker does with each order.
 */
export function followInOneThread(
  createFollower: () => (order: never) => Promise<unknown>,
): WorkerStandIn {
  return class InOneThread {
    static running = 0;
    onmessage: ((message: { readonly data: unknown }) => void) | undefined;
    readonly #follow = createFollower();
    #hasEnded = false;

    constructor() {
      InOneThread.running += 1;
    }

    postMessage(order: never): void {
      void this.#follow(order).then((data) => {
        if (!this.#hasEnded) this.onmessage?.({ data });
      });
    }

    terminate(): void {
      if (!this.#hasEnded) InOneThread.running -= 1;
      this.#hasEnded = true;
    }
  };
}
