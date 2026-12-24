// The bench of the memory body, for the tests of that body and of the kit itself.
import { keyOf } from "../keys.ts";
import type { StorageBody } from "../eraser-port.ts";
import { createMemoryStorage } from "../memory.ts";
import type { StorageStep } from "../step.ts";
import { deviceError, type StorageBench } from "./bench.ts";

/** Opens a body over the cells of a device, like {@link createMemoryStorage}. */
export type OpenOverCells = (options: {
  readonly cells: Map<string, string>;
  readonly steps: readonly StorageStep[];
}) => StorageBody;

/** Cells that a test can close for writing. */
class DeviceCells extends Map<string, string> {
  refusal: DOMException | undefined;
  takesBeforeRefusal = 0;

  override set(key: string, text: string): this {
    if (this.refusal !== undefined && this.takesBeforeRefusal === 0) throw this.refusal;
    if (this.refusal !== undefined) this.takesBeforeRefusal -= 1;
    return super.set(key, text);
  }
}

/**
 * Creates one empty device in memory.
 *
 * @param open - The body on the bench: the memory body, or a deliberately broken one that shows what the kit finds.
 */
export function createMemoryBench(open: OpenOverCells = createMemoryStorage): StorageBench {
  const cells = new DeviceCells();
  return {
    open: (steps) => open({ cells, steps }),
    restore: (copy) => {
      for (const [kindName, records] of Object.entries(copy)) {
        for (const record of records) cells.set(keyOf(kindName, record.id), JSON.stringify(record));
      }
      return Promise.resolve();
    },
    refuseWrites: (reason, after = 0) => {
      cells.refusal = deviceError(reason);
      cells.takesBeforeRefusal = after;
    },
    names: () => Promise.resolve([...cells.keys()]),
  };
}
