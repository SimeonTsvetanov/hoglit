// The name of a shelf: a field and the button that keeps it, for a new shelf and for one that gets another name.
import { LONGEST_SHELF_NAME } from "@app/core/library";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Button, TextField } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { planksWords } from "../planks-words.ts";
import "./own-shelves.css";

interface NameFormProps {
  /** The name of now. Empty for a new shelf. */
  readonly name?: string;
  /** What the button says. */
  readonly keepText: string;
  /** `true` when a press has led here: then the field has the focus, and a phone shows its keyboard. */
  readonly startsHere: boolean;
  /** What is wrong with the name that was given last. */
  readonly problem?: string | undefined;
  /** Hears the name, without spaces around it and never empty. */
  readonly onKeep: (name: string) => Promise<void>;
}

/** Draws it. Enter does what the button does. */
export function NameForm(props: NameFormProps): ReactNode {
  const { name = "", keepText, startsHere, problem, onKeep } = props;
  const say = useWords(planksWords);
  const [written, setWritten] = useState(name);
  const field = useRef<HTMLInputElement>(null);
  const isBusy = useRef(false);
  const startsHereAtFirst = useRef(startsHere);
  useEffect(() => {
    if (startsHereAtFirst.current) field.current?.focus({ preventScroll: true });
  }, []);
  const isEmpty = written.trim() === "";
  const keep = async (): Promise<void> => {
    if (isEmpty || isBusy.current) return; // Enter and the button together would make two of it
    isBusy.current = true;
    await onKeep(written.trim());
    isBusy.current = false;
  };
  return (
    <form
      className="library-name-form"
      onSubmit={(event) => {
        event.preventDefault();
        void keep();
      }}
    >
      <TextField
        field={field}
        label={say("own.name")}
        example={say("own.example")}
        written={written}
        onWrite={setWritten}
        longest={LONGEST_SHELF_NAME}
        enter="done"
        problem={problem}
      />
      <Button kind="main" disabled={isEmpty} onClick={() => void keep()}>
        {keepText}
      </Button>
    </form>
  );
}
