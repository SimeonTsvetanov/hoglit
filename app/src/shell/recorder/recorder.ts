// The start of the recorder, once for each start of the app.
import type { ErrorCode, ModuleContext } from "@app/core/contracts";
import { readClock } from "./device-clock.ts";
import { closeLeftSessions } from "./left-sessions.ts";
import { giveTools, type RecorderTools } from "./tools.ts";

/** What the app gives the recorder. The clock and the ids are those of the device, unless a test brings its own. */
export type RecorderOptions = Pick<RecorderTools, "appVersion" | "tellReader"> &
  Partial<Pick<RecorderTools, "now" | "makeId">>;

/**
 * Starts the recorder, and closes in the background what a killed app has left open.
 *
 * @param context - The context of `shell.recorder`.
 * @returns When every session that was left is closed. It never rejects, and the first screen does not wait for it: the app
 * opens all the same when the storage refuses.
 */
export async function startRecorder(
  context: ModuleContext,
  { tellReader, ...options }: RecorderOptions,
): Promise<void> {
  const told = new Set<ErrorCode>();
  giveTools(context, {
    now: readClock,
    makeId: () => crypto.randomUUID(),
    ...options,
    tellReader: (failure) => {
      // A storage that refuses does so again every 30 seconds. The reader needs to hear it once.
      if (told.has(failure.code)) return;
      told.add(failure.code);
      tellReader(failure);
    },
  });
  try {
    await closeLeftSessions(context);
  } catch (cause: unknown) {
    console.error(
      "The sessions of the last start were not closed. They are still stored, and the next start tries again. The cause " +
        "follows: a refusal of the storage is told to the reader, so this is a mistake of ours.",
      cause,
    );
  }
}
