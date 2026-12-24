// The name of the hedgehog: asked for once, with a suggestion that can be kept as it is, and changed whenever the reader likes.
import type { Failure } from "@app/core/contracts";
import { type ReactNode, type RefObject, useEffect, useId, useRef, useState } from "react";
import { FailureNote, type PartProps } from "../../../shell/layers/index.ts";
import { Button } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { keepName, LONGEST_NAME, tidyName } from "../name.ts";
import { companionWords } from "../words.ts";
import "./companion-name.css";

interface CompanionNameProps extends PartProps {
  /** `undefined` until the reader has given one: the question then stands open. */
  readonly name: string | undefined;
}

/** Shows the question for a name, or the button that asks it again. */
export function CompanionName({ context, name }: CompanionNameProps): ReactNode {
  const say = useWords(companionWords);
  const [isRenaming, setIsRenaming] = useState(false);
  const change = useRef<HTMLButtonElement>(null);
  const wasAsking = useRef(false);
  const isAsking = name === undefined || isRenaming;
  useEffect(() => {
    // The field with the focus is gone, and nobody has to begin again at the top of the screen.
    if (wasAsking.current && !isAsking) change.current?.focus();
    wasAsking.current = isAsking;
  }, [isAsking]);
  const close = (): void => {
    setIsRenaming(false);
  };
  if (isAsking) {
    return (
      <NameForm
        context={context}
        name={name}
        onKept={close}
        onCancel={name === undefined ? undefined : close}
      />
    );
  }
  return (
    <div className="companion-name">
      <Button
        ref={change}
        onClick={() => {
          setIsRenaming(true);
        }}
      >
        {say("name.change")}
      </Button>
    </div>
  );
}

interface NameFormProps extends CompanionNameProps {
  readonly onKept: () => void;
  readonly onCancel: (() => void) | undefined;
}

function NameForm({ context, name, onKept, onCancel }: NameFormProps): ReactNode {
  const say = useWords(companionWords);
  const [written, setWritten] = useState(() => name ?? say("name.suggested"));
  const [isEmpty, setIsEmpty] = useState(false);
  const [failure, setFailure] = useState<Failure>();
  const field = useRef<HTMLInputElement>(null);
  const isRenaming = name !== undefined;
  useEffect(() => {
    // Only after "Rename": on a screen that has just opened, the heading has the focus, and no keyboard hides the hedgehog.
    if (isRenaming) field.current?.select();
  }, [isRenaming]);
  const keep = async (): Promise<void> => {
    const tidy = tidyName(written);
    setIsEmpty(tidy === "");
    if (tidy === "") {
      field.current?.focus();
      return;
    }
    const refused = await keepName(context, tidy, name);
    setFailure(refused);
    if (refused === undefined) onKept();
  };
  return (
    <form
      className="companion-name"
      onSubmit={(event) => {
        event.preventDefault(); // Enter in the field
        void keep();
      }}
    >
      <NameField
        field={field}
        written={written}
        isEmpty={isEmpty}
        onWrite={(text) => {
          setWritten(text);
          setIsEmpty(false);
        }}
      />
      {failure && <FailureNote failure={failure} />}
      <div className="companion-name-buttons">
        <Button kind="main" onClick={() => void keep()}>
          {say("name.keep")}
        </Button>
        {onCancel && <Button onClick={onCancel}>{say("name.cancel")}</Button>}
      </div>
    </form>
  );
}

interface NameFieldProps {
  readonly field: RefObject<HTMLInputElement | null>;
  readonly written: string;
  /** Nothing was written, and the reader has tried to keep that. */
  readonly isEmpty: boolean;
  readonly onWrite: (text: string) => void;
}

function NameField({ field, written, isEmpty, onWrite }: NameFieldProps): ReactNode {
  const say = useWords(companionWords);
  const [fieldId, hintId] = [useId(), useId()];
  return (
    <>
      <label htmlFor={fieldId}>{say("name.label")}</label>
      <input
        ref={field}
        id={fieldId}
        className="companion-name-field"
        type="text"
        value={written}
        maxLength={LONGEST_NAME}
        autoComplete="off"
        enterKeyHint="done"
        aria-invalid={isEmpty}
        aria-describedby={isEmpty ? hintId : undefined}
        onChange={(event) => {
          onWrite(event.target.value);
        }}
      />
      {isEmpty && (
        <p id={hintId} role="alert">
          {say("name.empty")}
        </p>
      )}
    </>
  );
}
