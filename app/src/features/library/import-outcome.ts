// What an import has to say once it is over: a short note when all went well, a card when something asks for the reader.
import type { ImportAnswer } from "../../shell/import/index.ts";
import type { ImportView } from "./book-import.ts";

/** An import that is over, as the shelf tells it. */
export interface ImportOutcome {
  /** The books that are new on the shelf. */
  readonly addedIds: readonly string[];
  /** What did not become a new book, the refused first: those are looked for first. */
  readonly open: readonly Exclude<ImportAnswer, { readonly outcome: "added" }>[];
  /** Files that nobody can say anything about. After Stop there are none: the reader knows why. */
  readonly unanswered: number;
  /** Whether a short note is enough, which goes by itself. */
  readonly isQuiet: boolean;
}

/** Sorts the answers of an import into what is told in one sentence and what is shown one by one. */
export function describeOutcome({
  answers,
  unanswered,
  wasStopped,
}: Pick<
  Extract<ImportView, { readonly state: "done" }>,
  "answers" | "unanswered" | "wasStopped"
>): ImportOutcome {
  const unknown = wasStopped ? 0 : unanswered;
  const refused = answers.filter((answer) => answer.outcome === "refused");
  const known = answers.filter((answer) => answer.outcome === "alreadyThere");
  const open = [...refused, ...known] as ImportOutcome["open"]; // the narrowing of one type by its `outcome` stops at `&`
  return {
    addedIds: answers.flatMap((answer) => (answer.outcome === "added" ? [answer.bookId] : [])),
    open,
    unanswered: unknown,
    isQuiet: open.length === 0 && unknown === 0,
  };
}
