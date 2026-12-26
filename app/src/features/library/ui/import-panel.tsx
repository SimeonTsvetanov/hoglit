// What becomes of the files that the reader hands over: a line while they come, and what came of them (import-answers.tsx).
import { lazy, type ReactNode, Suspense } from "react";
import type { ImportView } from "../book-import.ts";
import type { ImportAnswersProps } from "./import-answers.tsx";
import { AddingLine } from "./import-line.tsx";

/** Comes with the first answer, because the shelf is on the first screen. Every device keeps it from the first visit on. */
const ImportAnswers = lazy(() =>
  import("./import-answers.tsx").then((file) => ({ default: file.ImportAnswers })),
);

interface ImportPanelProps extends Omit<ImportAnswersProps, "view"> {
  readonly view: ImportView;
  readonly onStop: () => void;
}

/** Empty until files are handed over. */
export function ImportPanel({ view, onStop, ...answers }: ImportPanelProps): ReactNode {
  return (
    // Always there, and empty most of the time: a screen reader only speaks of what changes in a place it knows already.
    // Not atomic: with every new file it would say the button again.
    <div role="status" aria-atomic="false">
      {view.state === "running" && <AddingLine {...view} onStop={onStop} />}
      <Suspense>{view.state === "done" && <ImportAnswers view={view} {...answers} />}</Suspense>
    </div>
  );
}
