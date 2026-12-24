// How the test of a kit finds out what a deliberately broken piece breaks.
import type { KitCheck } from "../kit.ts";

/**
 * Runs a whole kit and returns the promises that are broken, in the order of the kit. The checks run side by side, so one
 * that waits for its time to pass keeps no other waiting.
 *
 * @param createBench - Is called for each promise, so that no check meets what another one has left behind.
 */
export async function listBrokenPromises<Bench>(
  kit: readonly KitCheck<Bench>[],
  createBench: () => Bench,
): Promise<readonly string[]> {
  const isKept = await Promise.all(
    kit.map(({ run }) =>
      run(createBench()).then(
        () => true,
        () => false,
      ),
    ),
  );
  return kit.filter((_, index) => !isKept[index]).map(({ promise }) => promise);
}
