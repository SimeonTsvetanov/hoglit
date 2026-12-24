// Runs a kit on something that is wrong on purpose. For the tests of the kits themselves.
import type { KitCheck } from "../kit.ts";

/** Runs a whole kit and returns the promises that are broken. */
export async function listBrokenPromises<Bench>(
  kit: readonly KitCheck<Bench>[],
  bench: Bench,
): Promise<readonly string[]> {
  const broken: string[] = [];
  for (const { promise, run } of kit) {
    await run(bench).catch(() => broken.push(promise));
  }
  return broken;
}
