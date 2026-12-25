// The files that the reader hands over, from the first to the last answer. It draws nothing and knows no component.
import { createSubscribers, type ModuleContext } from "@app/core/contracts";
import type { Delivery, GivenFile } from "@app/platform/files";
import { type ImportAnswer, importBooks, type ImportProgress } from "../../shell/import/index.ts";

/** What the reader sees of an import. */
export type ImportView =
  | { readonly state: "none" }
  | {
      readonly state: "running";
      /** Missing until the first file is begun: another window may be adding books, and this one waits for it. */
      readonly progress: ImportProgress | undefined;
      /** The reader has pressed Stop, and the file that is under way still gets its answer. */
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
  /**
   * Adds files. What comes while others are on their way joins them, and all get their answers together.
   *
   * @returns Those of the files that need not be given again: all but those behind a Stop, and those without space.
   */
  readonly add: (given: Pick<Delivery, "files" | "refused">) => Promise<readonly GivenFile[]>;
  /** Stops after the file that is under way. */
  readonly stop: () => void;
  /** Takes the answers away. While files are on their way it does nothing. */
  readonly close: () => void;
}

/** What was handed over since the reader has last seen all answers. */
interface Batch {
  readonly answers: ImportAnswer[];
  readonly stopper: AbortController;
  givenCount: number;
  /** How many calls of `importBooks` have not answered. The import itself lets one wait for the other. */
  runningCount: number;
}

/** Brings some files of a batch to the shelf. Returns those that need not be given again. It never rejects. */
async function importAll(
  context: ModuleContext,
  files: readonly GivenFile[],
  { stopper: { signal }, answers }: Batch,
  show: (view: ImportView) => void,
): Promise<readonly GivenFile[]> {
  const settled: GivenFile[] = [];
  try {
    const answered = await importBooks(context, files, {
      onProgress: (progress) => {
        show({ state: "running", progress, isStopping: signal.aborted });
      },
      onSettled: (some) => {
        settled.push(...some);
      },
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
  return settled;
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
    subscribers.callAll();
  };

  const begin = (): Batch => {
    show({ state: "running", progress: undefined, isStopping: false });
    return { answers: [], stopper: new AbortController(), givenCount: 0, runningCount: 0 };
  };

  return {
    current: () => view,
    subscribe: subscribers.add,
    add: async ({ files, refused }) => {
      if (files.length + refused.length === 0) return []; // because the reader has closed the file window
      const joined = (batch ??= begin());
      joined.givenCount += files.length + refused.length;
      joined.answers.push(...refused.map((item) => ({ ...item, outcome: "refused" }) as const));
      joined.runningCount += 1;
      const settled = await importAll(context, files, joined, show);
      joined.runningCount -= 1;
      if (joined.runningCount > 0) return settled;
      batch = undefined;
      const { answers, givenCount, stopper } = joined;
      const unanswered =
        givenCount - answers.reduce((sum, { fileCount = 1 }) => sum + fileCount, 0);
      show({ state: "done", answers, unanswered, wasStopped: stopper.signal.aborted });
      return settled;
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
