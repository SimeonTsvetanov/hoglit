// The way to a worker that unpacks a part of a book: the page asks one thing after the other, and hears the answers in the same order.
import type { Failure, Result } from "@app/core/contracts";
import { failDamaged } from "../failures.ts";

/** The way to one worker. */
export interface WorkerLine<Order, Answer> {
  /** Asks for something. What the order holds is copied. */
  readonly ask: (order: Order) => Promise<Answer | Result<never>>;
  /** Ends the worker. Who still waits for an answer gets a failure. */
  readonly close: () => void;
}

/** Opens the way to a worker that was just started, and that answers each order with one message. */
export function openLine<Order, Answer>(worker: Worker): WorkerLine<Order, Answer> {
  /** Who waits, the first one first: the worker answers in the order of the questions. */
  let waiting: ((answer: Answer | Result<never>) => void)[] = [];
  let ended: Result<never> | undefined;
  const end = (answer: Result<never>): void => {
    if (ended !== undefined) return;
    ended = answer;
    worker.terminate();
    for (const tell of waiting) tell(answer);
    waiting = [];
  };
  worker.onmessage = ({ data }: MessageEvent<Answer>) => {
    waiting.shift()?.(data);
  };
  worker.onerror = (event) => {
    event.preventDefault(); // it is told here, and is no error of the page
    end({ ok: false, error: NOT_LOADED });
  };
  return {
    ask: (order) =>
      new Promise((resolve) => {
        if (ended !== undefined) {
          resolve(ended);
          return;
        }
        waiting.push(resolve);
        worker.postMessage(order);
      }),
    close: () => {
      end(failDamaged("The book was closed."));
    },
  };
}

/** The worker never throws, so this is a script that did not come: there is no connection. */
const NOT_LOADED: Failure = { code: "ENGINE_NOT_LOADED" };
