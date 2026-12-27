// The files that the reader hands over, from the first to the last answer. It draws nothing and knows no component.
import { createSubscribers, type ModuleContext } from "@app/core/contracts";
import type { Delivery } from "@app/platform/files";
import {
  type ImportAnswer,
  importBooks,
  type ImportProgress,
  tellUnderWay,
  type UnderWay,
} from "../../shell/import/index.ts";
import { describeOutcome } from "./import-outcome.ts";

/** What the reader sees of an import. */
export type ImportView =
  | { readonly state: "none" }
  | {
      readonly state: "running";
      /** Missing until the first file is begun: another window may be adding books, and this one waits for it. */
      readonly progress: ImportProgress | undefined;
      /** The reader has pressed Stop, and the file that is under way is being let go of. */
      readonly isStopping: boolean;
    }
  | {
      readonly state: "done";
      /** One for each file, and one for each thing that was no file. */
      readonly answers: readonly ImportAnswer[];
      /** How many files got none, because the reader has stopped it or the app made a mistake. */
      readonly unanswered: number;
      /** The reader has pressed Stop, so files without an answer are no surprise. */
      readonly wasStopped: boolean;
    };

/** Brings files to the shelf and remembers what became of each until the reader has seen it. */
export interface BookImport {
  readonly current: () => ImportView;
  readonly subscribe: (onChange: () => void) => () => void;
  /** Adds files. What comes while others are on their way joins them, and all get their answers together. */
  readonly add: (given: Omit<Delivery, "way">) => Promise<void>;
  /** Stops at once: the file that is under way is let go of, and nothing of it stays. */
  readonly stop: () => void;
  /** Takes the answers away. While files are on their way it does nothing. */
  readonly close: () => void;
}

/** What was handed over since the reader has last seen all answers. */
interface Batch {
  readonly answers: ImportAnswer[];
  readonly stopper: AbortController;
  givenCount: number;
  /** Whether nobody has asked for any of it, so that nothing may stand in the way of the reader. */
  isUnasked: boolean;
  /** How many calls of `importBooks` have not answered. The import itself lets one wait for the other. */
  runningCount: number;
}

const createBatch = (): Batch => ({
  answers: [],
  stopper: new AbortController(),
  isUnasked: true, // until something comes that was asked for
  givenCount: 0,
  runningCount: 0,
});

/** Brings some files of a batch to the shelf. It never rejects. */
async function importAll(
  context: ModuleContext,
  { files, settle, done }: Omit<Delivery, "way">,
  { stopper: { signal }, answers }: Batch,
  show: (view: ImportView) => void,
): Promise<void> {
  try {
    const answered = await importBooks(context, files, {
      onProgress: (progress) => {
        show({ state: "running", progress, isStopping: signal.aborted });
      },
      ...(settle && { onSettled: settle }),
      signal,
    });
    answers.push(...answered);
  } catch (cause: unknown) {
    console.error(
      "An import ended in the middle through a mistake of ours, and the reader is told how many files have no answer. " +
        "The cause follows; repair what it names.",
      cause,
    );
  }
  done?.();
}

/** Says of an import what others may draw, such as the hedgehog that pulls the book in. */
function describeUnderWay(view: ImportView, batch: Batch | undefined): UnderWay {
  if (view.state === "none") return view;
  if (view.state === "done") {
    return { state: "over", addedCount: describeOutcome(view).addedIds.length };
  }
  return { state: "coming", progress: view.progress, isUnasked: batch?.isUnasked === true };
}

/**
 * Creates it.
 *
 * @param context - The context of `shell.import`.
 */
export function createBookImport(context: ModuleContext): BookImport {
  let view: ImportView = { state: "none" };
  let batch: Batch | undefined;
  const subscribers = createSubscribers((cause) => {
    console.error("A function given to subscribe of the import failed. Repair it:", cause);
  });
  const show = (next: ImportView): void => {
    view = next;
    tellUnderWay(describeUnderWay(next, batch));
    subscribers.callAll();
  };

  return {
    current: () => view,
    subscribe: subscribers.add,
    add: async (given) => {
      const { files, refused } = given;
      if (files.length + refused.length === 0) return; // because the reader has closed the file window
      const isFirst = batch === undefined;
      const joined = (batch ??= createBatch());
      joined.isUnasked &&= given.isUnasked === true;
      if (isFirst) show({ state: "running", progress: undefined, isStopping: false });
      joined.givenCount += files.length + refused.length;
      joined.answers.push(...refused.map((item) => ({ ...item, outcome: "refused" }) as const));
      joined.runningCount += 1;
      await importAll(context, given, joined, show);
      joined.runningCount -= 1;
      if (joined.runningCount > 0) return;
      batch = undefined;
      const { answers, givenCount, stopper } = joined;
      const unanswered =
        givenCount - answers.reduce((sum, { fileCount = 1 }) => sum + fileCount, 0);
      show({ state: "done", answers, unanswered, wasStopped: stopper.signal.aborted });
    },
    stop: () => {
      if (batch === undefined || view.state !== "running") return;
      batch.stopper.abort();
      show({ ...view, isStopping: true });
    },
    close: () => {
      if (view.state === "done") show({ state: "none" });
    },
  };
}
