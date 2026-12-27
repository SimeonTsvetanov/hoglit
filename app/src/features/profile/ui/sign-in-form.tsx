// What somebody reads and answers before they sign in: what goes to the server, whether they are 16, and the button.
import { privacyPath, textPagePath } from "@app/core/contracts";
import { type ReactNode, useId, useState } from "react";
import type { PartProps } from "../../../shell/layers/index.ts";
import { Button, Section, Segments, TextLink } from "../../../shell/look/index.ts";
import { useLanguage, useWords } from "../../../shell/words/index.ts";
import { signIn } from "../profile-store.ts";
import { openedWords } from "../words.ts";
import google from "./google.svg";

/**
 * The question about the age stands before the button, and its answer is kept nowhere. Sixteen is the highest limit that any country
 * of the EU has set (docs/PROFILE.md).
 */
export function SignInForm({ context }: PartProps): ReactNode {
  const say = useWords(openedWords);
  const [language] = useLanguage();
  const [isOldEnough, setIsOldEnough] = useState<boolean>();
  const [isAsking, setIsAsking] = useState(false);
  const question = useId();
  const goOn = (): void => {
    if (isOldEnough === true) void signIn(context);
    else setIsAsking(true);
  };
  return (
    <>
      <WhatGoes />
      <div className="profile-form">
        <p id={question} className="profile-question">
          {say("age")}
        </p>
        <Segments<boolean | undefined>
          labelledBy={question}
          choices={[
            { value: true, text: say("age.yes") },
            { value: false, text: say("age.no") },
          ]}
          chosen={isOldEnough}
          onChoose={(answer) => {
            setIsOldEnough(answer);
            setIsAsking(false);
          }}
        />
        <p role="status">
          {isOldEnough === false && say("age.tooYoung")}
          {isAsking && say("age.unanswered")}
        </p>
        {isOldEnough !== false && (
          <>
            <Button kind="main" onClick={goOn}>
              <img className="profile-google" src={google} alt="" />
              {say("signIn")}
            </Button>
            <div>
              <p>{say("terms.accept")}</p>
              <TextLink href={textPagePath("terms", language)}>{say("terms")}</TextLink>
            </div>
          </>
        )}
      </div>
    </>
  );
}

function WhatGoes(): ReactNode {
  const say = useWords(openedWords);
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
        <p>{say("goes.device")}</p>
        <TextLink href={privacyPath(language)}>{say("privacy")}</TextLink>
      </Section>
    </>
  );
}
