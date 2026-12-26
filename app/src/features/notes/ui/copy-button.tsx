// The button that copies words and says in its own place whether that worked.
import { type ReactNode, useState } from "react";
import { Action } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { COPY } from "../drawings.ts";
import { copyWords } from "../hand-over.ts";
import { notesWords } from "../words.ts";

/** Draws it, with its word below the drawing. */
export function CopyButton({ words }: { readonly words: string }): ReactNode {
  const say = useWords(notesWords);
  const [outcome, setOutcome] = useState<"copied" | "notCopied">();
  const copy = async (): Promise<void> => {
    setOutcome((await copyWords(words)) ? "copied" : "notCopied");
  };
  return (
    <Action
      icon={outcome === "copied" ? "tick" : COPY}
      text={say(outcome ?? "copy")}
      saysOutcome
      onClick={() => void copy()}
    />
  );
}
