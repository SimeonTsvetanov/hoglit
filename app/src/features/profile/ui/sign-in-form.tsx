// What somebody reads and answers before they sign in: what goes to the server, how old they are, and the button.
import { privacyPath, textPagePath } from "@app/core/contracts";
import { type ReactNode, useId, useRef, useState } from "react";
import type { PartProps } from "../../../shell/layers/index.ts";
import { Button, Section, TextLink } from "../../../shell/look/index.ts";
import { useLanguage, useWords } from "../../../shell/words/index.ts";
import { isOldEnough } from "../old-enough.ts";
import { signIn } from "../profile-store.ts";
import { profileWords } from "../words.ts";
import google from "./google.svg";

/** The question for the year stands before the button, and its answer is kept nowhere. */
export function SignInForm({ context }: PartProps): ReactNode {
  const say = useWords(profileWords);
  const [language] = useLanguage();
  const [written, setWritten] = useState("");
  const [refusal, setRefusal] = useState<"year.unclear" | "year.tooYoung">();
  const field = useRef<HTMLInputElement>(null);
  const [fieldId, noteId] = [useId(), useId()];
  const goOn = (): void => {
    const answer = isOldEnough(written, new Date().getFullYear());
    if (answer === true) {
      void signIn(context);
      return;
    }
    setRefusal(answer === false ? "year.tooYoung" : "year.unclear");
    field.current?.focus();
  };
  return (
    <>
      <WhatGoes />
      <form
        className="profile-form"
        onSubmit={(event) => {
          event.preventDefault(); // Enter in the field
          goOn();
        }}
      >
        <label htmlFor={fieldId}>{say("year")}</label>
        <input
          ref={field}
          id={fieldId}
          className="profile-year"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          maxLength={4}
          value={written}
          aria-describedby={noteId}
          aria-invalid={refusal !== undefined}
          onChange={(event) => {
            setWritten(event.target.value);
            setRefusal(undefined);
          }}
        />
        <p id={noteId} role={refusal && "alert"}>
          {say(refusal ?? "year.why")}
        </p>
        <Button kind="main" onClick={goOn}>
          <img className="profile-google" src={google} alt="" />
          {say("signIn")}
        </Button>
        <div>
          <p>{say("terms.accept")}</p>
          <TextLink href={textPagePath("terms", language)}>{say("terms")}</TextLink>
        </div>
      </form>
    </>
  );
}

function WhatGoes(): ReactNode {
  const say = useWords(profileWords);
  const [language] = useLanguage();
  return (
    <>
      <p className="profile-lead">{say("lead")}</p>
      <Section title={say("goes")}>
        <ul className="profile-list">
          <li>{say("goes.hedgehog")}</li>
          <li>{say("goes.reading")}</li>
          <li>{say("goes.never")}</li>
        </ul>
        <TextLink href={privacyPath(language)}>{say("privacy")}</TextLink>
      </Section>
    </>
  );
}
