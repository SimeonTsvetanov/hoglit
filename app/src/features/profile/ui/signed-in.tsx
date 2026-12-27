// What a reader who is signed in can do with the profile.
import type { ReactNode } from "react";
import { openScreen, type PartProps, startAnew } from "../../../shell/layers/index.ts";
import { Button, Row, Rows, Section } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { catchUp, type ProfileView, signOut } from "../profile-store.ts";
import { openedWords } from "../words.ts";
import { BookListSwitch } from "./book-list-switch.tsx";
import { MyData } from "./my-data.tsx";

/** How it stands, the consent to the list of books, and the ways out. */
export function SignedIn({ context, view }: PartProps & { readonly view: ProfileView }): ReactNode {
  const say = useWords(openedWords);
  const isBusy = view.doing !== "nothing";
  return (
    <>
      <div className="profile-now">
        <p role="status">{say(sentenceOf(view))}</p>
        {view.arrived > 0 ? (
          <Button kind="main" disabled={isBusy} onClick={startAnew}>
            {say("arrived.show")}
          </Button>
        ) : (
          <Button disabled={isBusy} onClick={() => void catchUp(context)}>
            {say("catchUp")}
          </Button>
        )}
      </div>
      <BookListSwitch context={context} />
      <Section title={say("data")}>
        <MyData context={context} />
        <Rows>
          <Row
            icon="return"
            text={say("signOut")}
            note={say("signOut.note")}
            onClick={() => void signOut(context, "this")}
          />
          <Row
            icon="shield"
            text={say("signOutAll")}
            note={say("signOutAll.note")}
            onClick={() => void signOut(context, "all")}
          />
          <Row
            icon="remove"
            text={say("delete")}
            note={say("delete.note")}
            onClick={() => {
              openScreen("alert.delete-profile");
            }}
          />
        </Rows>
      </Section>
    </>
  );
}

function sentenceOf({
  doing,
  arrived,
  failure,
}: ProfileView): "catchingUp" | "signingOut" | "deleting" | "arrived" | "waits" | "same" {
  if (doing === "signingOut" || doing === "deleting") return doing;
  if (doing !== "nothing") return "catchingUp";
  if (arrived > 0) return "arrived";
  return failure ? "waits" : "same";
}
