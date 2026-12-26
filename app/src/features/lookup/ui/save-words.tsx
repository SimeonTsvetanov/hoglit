// The button that saves the words as a table, which programs for learning words and for tables can open.
import type { Failure, ModuleContext } from "@app/core/contracts";
import { type KeptWord, writeWords } from "@app/core/lookup";
import { filesPort } from "@app/platform/files";
import { type ReactNode, useState } from "react";
import { FailureNote } from "../../../shell/layers/index.ts";
import { Button } from "../../../shell/look/index.ts";
import type { KnownBooks } from "../../../shell/reading/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { lookupWords } from "../words.ts";

interface SaveWordsProps {
  readonly context: ModuleContext;
  /** In the order of the list. */
  readonly words: readonly KeptWord[];
  readonly known: KnownBooks;
}

/** Draws it, and what came of it. */
export function SaveWords({ context, words, known }: SaveWordsProps): ReactNode {
  const say = useWords(lookupWords);
  const [outcome, setOutcome] = useState<Failure | "saved">();
  const save = async (): Promise<void> => {
    setOutcome(undefined); // so that a second press is read out again
    const table = writeWords(
      words,
      [say("column.word"), say("column.meaning"), say("column.sentence"), say("column.book")],
      (bookId) => known.books.get(bookId)?.title ?? "",
    );
    const content = new Blob([table], { type: "text/csv" });
    const saved = await context
      .bodyOf(filesPort)
      .save({ name: `${say("save.name")}.csv`, content });
    if (!saved.ok) setOutcome(saved.error);
    else if (saved.value) setOutcome("saved");
  };
  return (
    <div className="lookup-save">
      <Button onClick={() => void save()}>{say("save")}</Button>
      <p role="status">{outcome === "saved" && say("saved.file")}</p>
      {typeof outcome === "object" && <FailureNote failure={outcome} />}
    </div>
  );
}
