// The switch for the list of books on the server. It is off until the reader turns it on.
import type { Failure } from "@app/core/contracts";
import { type ReactNode, useEffect, useState } from "react";
import { FailureNote, type PartProps } from "../../../shell/layers/index.ts";
import { Section, Segments } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { keepAnswer, readsAlong } from "../book-list.ts";
import { catchUp, useProfile } from "../profile-store.ts";
import { profileWords } from "../words.ts";

/** Asks with the whole text of the consent in sight. What it says is done at once. */
export function BookListSwitch({ context }: PartProps): ReactNode {
  const say = useWords(profileWords);
  const { doing } = useProfile();
  const [isKept, setIsKept] = useState<boolean>();
  const [failure, setFailure] = useState<Failure>();
  useEffect(() => {
    let isHere = true;
    // Another device may have answered: it is read anew after each catching up.
    if (doing === "nothing") {
      void readsAlong(context).then((kept) => {
        if (!isHere) return;
        setFailure(kept.ok ? undefined : kept.error);
        if (kept.ok) setIsKept(kept.value);
      });
    }
    return () => {
      isHere = false;
    };
  }, [context, doing]);
  const choose = async (next: boolean): Promise<void> => {
    if (next === isKept) return;
    const saved = await keepAnswer(context, next);
    setFailure(saved.ok ? undefined : saved.error);
    if (!saved.ok) return;
    setIsKept(next);
    await catchUp(context);
  };
  return (
    <Section title={say("bookList")}>
      <p className="profile-consent">{say("bookList.consent")}</p>
      {isKept !== undefined && (
        <Segments
          label={say("bookList")}
          choices={[
            { value: false, text: say("bookList.off") },
            { value: true, text: say("bookList.on") },
          ]}
          chosen={isKept}
          onChoose={(next) => void choose(next)}
        />
      )}
      {failure && <FailureNote failure={failure} />}
    </Section>
  );
}
