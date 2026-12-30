// The button that saves the notes to a file, and what came of it.
import type { Failure, ModuleContext } from "@app/core/contracts";
import { type ReactNode, useState } from "react";
import { FailureNote } from "../../../shell/layers/index.ts";
import { Button } from "../../../shell/look/index.ts";
import { useLanguage, useWords } from "../../../shell/words/index.ts";
import type { KnownBooks } from "../../../shell/reading/index.ts";
import type { NotesGroup } from "../noted-books.ts";
import { saveNotes } from "../save-notes.ts";
import { notesWords } from "../words.ts";

interface SaveNotesProps {
  readonly context: ModuleContext;
  readonly groups: readonly NotesGroup[];
  readonly known: KnownBooks;
}

/** Draws it. */
export function SaveNotes({ context, groups, known }: SaveNotesProps): ReactNode {
  const say = useWords(notesWords);
  const [language] = useLanguage();
  const [outcome, setOutcome] = useState<Failure | "saved">();
  const save = async (): Promise<void> => {
    setOutcome(undefined); // so that a second press is read out again
    const texts = {
      name: say("save.name"),
      bookmark: say("bookmark"),
      page: say("page"),
      chapter: say("chapter"),
      noBook: say("noBook"),
    };
    const saved = await saveNotes(context, { groups, known, language, texts });
    if (!saved.ok) setOutcome(saved.error);
    else if (saved.value) setOutcome("saved");
  };
  return (
    <div className="notes-save">
      <Button onClick={() => void save()}>{say("save")}</Button>
      <p role="status">{outcome === "saved" && say("saved")}</p>
      {typeof outcome === "object" && <FailureNote failure={outcome} />}
    </div>
  );
}
