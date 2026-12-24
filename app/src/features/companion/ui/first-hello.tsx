// The hedgehog in the first run: its picture, and the step in which it says hello and gets its name.
import { COMPANION_NAME, COMPANION_NAME_ID } from "@app/core/companion";
import { storagePort } from "@app/platform/storage";
import { type ReactNode, useEffect, useId, useState } from "react";
import { type FirstRunStepProps, Step } from "../../../shell/layers/index.ts";
import { Button } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { keepName, LONGEST_NAME, tidyName } from "../name.ts";
import { companionWords } from "../words.ts";
import { HedgehogScene } from "./hedgehog-scene.tsx";
import "./companion-name.css";

/** The hedgehog as it is before anything was read. */
export function FirstPicture(): ReactNode {
  return <HedgehogScene age="baby" opensRoom={false} />;
}

/** Asks for the name. Whoever writes nothing keeps the usual one. */
export function FirstHello({ context, progress, onDone, onBack }: FirstRunStepProps): ReactNode {
  const say = useWords(companionWords);
  /** The name that was kept before, when the reader has come back to this step. */
  const [before, setBefore] = useState<string>();
  /** Missing until the reader has written something, so that the usual name follows the language. */
  const [written, setWritten] = useState<string>();
  useEffect(() => {
    void context
      .bodyOf(storagePort)
      .read(COMPANION_NAME, COMPANION_NAME_ID)
      .then((kept) => {
        if (kept.ok) setBefore(kept.value?.name);
      });
  }, [context]);
  const usual = before ?? say("name.suggested");
  const keep = (): void => {
    onDone(); // whatever the storage says: the screen of the hedgehog asks again when no name was kept
    const name = tidyName(written ?? usual);
    void keepName(context, name === "" ? usual : name, before).then((failure) => {
      if (failure) {
        console.warn("The name of the hedgehog was not kept. docs/ERRORS.md says why:", failure);
      }
    });
  };
  return (
    <Step
      title={say("hello.title")}
      progress={progress}
      lead={say("hello.lead")}
      picture={<FirstPicture />}
      onBack={onBack}
      next={
        <Button kind="main" onClick={keep}>
          {say("hello.next")}
        </Button>
      }
    >
      <NameField name={written ?? usual} onWrite={setWritten} onKeep={keep} />
    </Step>
  );
}

interface NameFieldProps {
  readonly name: string;
  readonly onWrite: (text: string) => void;
  /** Enter in the field. */
  readonly onKeep: () => void;
}

function NameField({ name, onWrite, onKeep }: NameFieldProps): ReactNode {
  const say = useWords(companionWords);
  const [fieldId, hintId] = [useId(), useId()];
  return (
    <form
      className="companion-name"
      onSubmit={(event) => {
        event.preventDefault();
        onKeep();
      }}
    >
      <label htmlFor={fieldId}>{say("hello.label")}</label>
      <input
        id={fieldId}
        className="companion-name-field"
        type="text"
        value={name}
        maxLength={LONGEST_NAME}
        autoComplete="off"
        enterKeyHint="next"
        aria-describedby={hintId}
        onChange={(event) => {
          onWrite(event.target.value);
        }}
      />
      <p id={hintId}>{say("hello.hint")}</p>
    </form>
  );
}
