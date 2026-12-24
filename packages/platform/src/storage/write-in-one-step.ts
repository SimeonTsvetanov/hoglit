// Reading, deciding and writing as one step of the device, for every call that writes over what it has read.
import type { Result } from "@app/core/contracts";
import { attempt, type StorageDevice, type Writes } from "./device.ts";

/**
 * Lets `decide` choose, inside the uninterrupted step of the device, what to write.
 *
 * What `decide` refuses or throws is carried around the device and not through it: a database would report a bug of the
 * caller as an error of its own, and the reader would hear of a full or blocked storage.
 *
 * @param keys - What `decide` gets to see, as in `replace` of the device: `"all"` for everything that is stored.
 */
export async function writeInOneStep(
  device: StorageDevice,
  keys: readonly string[] | "all",
  decide: (kept: ReadonlyMap<string, unknown>) => Result<Writes>,
): Promise<Result<void>> {
  // Two lists of at most one, because the compiler does not see that a callback gives a variable its value.
  const refusals: Result<void>[] = [];
  const bugs: unknown[] = [];
  const written = await attempt(() =>
    device.replace(keys, (kept) => {
      try {
        const decided = decide(kept);
        if (decided.ok) return decided.value;
        refusals.push(decided);
      } catch (bug: unknown) {
        bugs.push(bug);
      }
      return new Map();
    }),
  );
  if (bugs.length > 0) throw bugs[0];
  return refusals[0] ?? written;
}
