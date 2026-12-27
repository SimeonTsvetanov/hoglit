// Asks somebody who has no profile yet for the code of the invitation, while the sign-in is open to few.
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { PartProps } from "../../../shell/layers/index.ts";
import { Button, TextField } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { joinInvited, leaveInvitation, type ProfileView } from "../profile-store.ts";
import { openedWords } from "../words.ts";

/** Room for a code with its dashes, and for the spaces that somebody copies along. */
const LONGEST_CODE = 40;

/** It stays while the server is asked, so that a code with one wrong letter does not have to be written anew. */
export function InvitationForm({
  context,
  view,
}: PartProps & { readonly view: ProfileView }): ReactNode {
  const say = useWords(openedWords);
  const [code, setCode] = useState("");
  const [isEmpty, setIsEmpty] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const isWrong = view.invitation === "wrong" && view.doing === "nothing";
  useEffect(() => {
    if (isWrong) field.current?.focus();
  }, [isWrong]);
  const goOn = (): void => {
    setIsEmpty(code.trim() === "");
    if (code.trim() === "") field.current?.focus();
    else void joinInvited(context, code);
  };
  const problem = isEmpty ? say("invite.empty") : undefined;
  return (
    <form
      className="profile-invite"
      onSubmit={(event) => {
        event.preventDefault(); // Enter in the field
        goOn();
      }}
    >
      <p className="profile-lead">{say("invite")}</p>
      <p>{say("invite.why")}</p>
      <TextField
        field={field}
        label={say("invite.label")}
        written={code}
        longest={LONGEST_CODE}
        enter="go"
        isCode
        problem={isWrong && !isEmpty ? say("invite.wrong") : problem}
        onWrite={(text) => {
          setCode(text);
          setIsEmpty(false);
        }}
      />
      <div className="profile-buttons">
        <Button kind="main" disabled={view.doing !== "nothing"} onClick={goOn}>
          {say("invite.go")}
        </Button>
        <Button disabled={view.doing !== "nothing"} onClick={leaveInvitation}>
          {say("invite.leave")}
        </Button>
      </div>
    </form>
  );
}
