// What the worker does with an order. Apart from draw-worker.ts, so that a test can ask it without a worker.
import { failDamaged, failTooLarge } from "@app/engines/books";
import { drawPage } from "../page/draw-page.ts";
import { readPage } from "../page/read-page.ts";
import { writePng } from "../page/write-png.ts";
import type { DrawAnswer, DrawOrder } from "./messages.ts";

/** Draws a page. It never rejects: a rejection in a worker reaches nobody. */
export async function followOrder({ chunks, room }: DrawOrder): Promise<DrawAnswer> {
  try {
    const layers = readPage(chunks);
    if (!layers.ok) return layers;
    return { ok: true, value: await writePng(drawPage(layers.value, room)) };
  } catch (cause) {
    // A browser without memory throws a RangeError.
    return cause instanceof RangeError ? failTooLarge(cause) : failDamaged(cause);
  }
}
