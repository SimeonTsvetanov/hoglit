// What the worker does with each order. Apart from unpack-worker.ts, so that a test can ask it without a worker.
import { failDamaged, failTooLarge } from "@app/engines/books";
import { COMIC_LIMITS } from "../limits.ts";
import type { UnpackAnswer, UnpackOrder } from "./messages.ts";
import { createUnpacker, type Unpacker } from "./unpacker.ts";

/** Makes what follows the orders for one archive. It never rejects: a rejection in a worker reaches nobody. */
export function createFollower(): (order: UnpackOrder) => Promise<UnpackAnswer> {
  let unpacker: Unpacker | undefined;
  /** One order after the other: the unpacker is in the middle of a file while it works. */
  let queue: Promise<unknown> = Promise.resolve();

  const follow = async (order: UnpackOrder): Promise<UnpackAnswer> => {
    if (order.kind === "begin") unpacker = await createUnpacker(order.size, COMIC_LIMITS);
    if (unpacker === undefined) throw new Error("The archive was not begun.");
    if (order.kind === "piece") unpacker.take(order.at, order.bytes);
    if (order.kind === "list") {
      const paths = unpacker.list();
      return paths.ok ? { ok: true, value: { paths: paths.value } } : paths;
    }
    if (order.kind === "read") {
      const bytes = await unpacker.read(order.path);
      return bytes.ok ? { ok: true, value: { bytes: bytes.value } } : bytes;
    }
    return { ok: true, value: {} };
  };

  return (order) => {
    const answer = queue.then(() => follow(order)).catch(explain);
    queue = answer;
    return answer;
  };
}

/** A browser without memory throws a RangeError. Anything else comes from an archive that leads the unpacker astray. */
function explain(cause: unknown): UnpackAnswer {
  const reason = String(cause);
  return cause instanceof RangeError ? failTooLarge(reason) : failDamaged(reason);
}
