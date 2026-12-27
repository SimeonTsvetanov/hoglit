// The screen of the profile: the way in for somebody who is not signed in, and everything about the profile for who is.
import { storagePort } from "@app/platform/storage";
import { type ReactNode, useEffect, useState } from "react";
import {
  closeScreen,
  FailureNote,
  FIRST_RUN,
  openScreen,
  type PartProps,
  Screen,
  startAnew,
  useHasScreen,
} from "../../../shell/layers/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { goOnAfterGoogle, lookUp, type ProfileView, useProfile } from "../profile-store.ts";
import { useOpenedWords } from "../use-opened-words.ts";
import { openedWords, profileWords } from "../words.ts";
import { InvitationForm } from "./invitation-form.tsx";
import { SignInForm } from "./sign-in-form.tsx";
import { SignedIn } from "./signed-in.tsx";
import "./profile.css";

/** Google sends the reader back to this screen, so it looks for the answer first. */
export function ProfileScreen({ context }: PartProps): ReactNode {
  const say = useWords(profileWords);
  const view = useProfile();
  const [isBack, setIsBack] = useState(false);
  useEffect(() => {
    void lookUp(context)
      .then(() => goOnAfterGoogle(context))
      .then(setIsBack);
  }, [context]);
  useBackToFirstRun(context, isBack && view.isSignedIn === true && view.doing === "nothing");
  const hasNews = view.arrived > 0;
  // The other screens have read what was there before. Whoever leaves this one finds what has come.
  useEffect(() => (hasNews ? startAnew : undefined), [hasNews]);
  return (
    <Screen title={say("title")}>
      <OpenedProfile context={context} view={view} />
    </Screen>
  );
}

/**
 * A browser comes back from Google to this screen. Whoever had left from the first run goes on there, and does not land on a
 * shelf without having met the hedgehog.
 */
function useBackToFirstRun(context: PartProps["context"], isIn: boolean): void {
  const hasFirstRun = useHasScreen("main.first-run");
  useEffect(() => {
    if (!isIn || !hasFirstRun) return;
    void context
      .bodyOf(storagePort)
      .read(FIRST_RUN, "app")
      .then((kept) => {
        if (!kept.ok || kept.value?.isDone === true) return;
        closeScreen("main.profile");
        openScreen("main.first-run");
      });
  }, [context, isIn, hasFirstRun]);
}

function OpenedProfile(props: PartProps & { readonly view: ProfileView }): ReactNode {
  return useOpenedWords() && <State {...props} />;
}

/** What there is to do depends on whether the reader is signed in. */
function State({ context, view }: PartProps & { readonly view: ProfileView }): ReactNode {
  const say = useWords(openedWords);
  return (
    <div className="profile-page">
      <p role="status" className="profile-status">
        {view.doing === "signingIn" && say("signingIn")}
        {view.isDeleted && say("deleted")}
      </p>
      {view.isSignedIn === true && <SignedIn context={context} view={view} />}
      {view.failure && <FailureNote failure={view.failure} />}
      {view.isSignedIn === false && view.invitation !== "none" && (
        <InvitationForm context={context} view={view} />
      )}
      {view.isSignedIn === false && view.invitation === "none" && view.doing === "nothing" && (
        <SignInForm context={context} />
      )}
    </div>
  );
}
