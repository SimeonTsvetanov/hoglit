// The way into the profile on the first screen of the first run: one button, and below it what somebody says yes to with it.
import { privacyPath, textPagePath } from "@app/core/contracts";
import { type ReactNode, useEffect, useEffectEvent, useRef } from "react";
import { FailureNote, type FirstRunSignInProps } from "../../../shell/layers/index.ts";
import { Button, TextLink } from "../../../shell/look/index.ts";
import { useLanguage, useWords } from "../../../shell/words/index.ts";
import { goOnAfterGoogle, lookUp, type ProfileView, signIn, useProfile } from "../profile-store.ts";
import { useOpenedWords } from "../use-opened-words.ts";
import { openedWords } from "../words.ts";
import google from "./google.svg";
import { InvitationForm } from "./invitation-form.tsx";
import "./profile.css";

/**
 * Signs in, and leads on as soon as that has worked. Whoever comes back to this step with a profile sees that it is open.
 *
 * Here the age is no question: the button says that the reader is 16, as the line below it tells. The screen of the profile
 * asks, for whoever wants to think about it (docs/PROFILE.md).
 */
export function FirstSignIn({ context, onDone }: FirstRunSignInProps): ReactNode {
  const view = useProfile();
  const hasWords = useOpenedWords();
  // A browser comes back from Google to a new page, which finds the answer here.
  useEffect(() => {
    void lookUp(context).then(() => goOnAfterGoogle(context));
  }, [context]);
  const wasSigningIn = useRef(false);
  const leadOn = useEffectEvent(onDone);
  const isIn = view.isSignedIn === true && view.doing === "nothing";
  useEffect(() => {
    if (view.doing === "signingIn") wasSigningIn.current = true;
    else if (isIn && wasSigningIn.current) leadOn();
  }, [view.doing, isIn]);
  if (!hasWords) return null;
  if (view.isSignedIn === false && view.invitation !== "none") {
    return <InvitationForm context={context} view={view} />;
  }
  return <Way view={view} onSignIn={() => void signIn(context)} onDone={onDone} />;
}

interface WayProps {
  readonly view: ProfileView;
  readonly onSignIn: () => void;
  readonly onDone: () => void;
}

function Way({ view, onSignIn, onDone }: WayProps): ReactNode {
  const say = useWords(openedWords);
  if (view.isSignedIn === true) {
    return (
      <div className="profile-first">
        <p role="status">{say(view.doing === "nothing" ? "first.in" : "signingIn")}</p>
        <Button kind="main" disabled={view.doing !== "nothing"} onClick={onDone}>
          {say("first.next")}
        </Button>
      </div>
    );
  }
  return (
    <div className="profile-first">
      <button
        type="button"
        className="profile-google-button"
        disabled={view.doing !== "nothing"}
        onClick={onSignIn}
      >
        <img className="profile-google" src={google} alt="" />
        {say("signIn")}
      </button>
      <p role="status" className="profile-status">
        {view.doing === "signingIn" && say("signingIn")}
      </p>
      {view.failure && <FailureNote failure={view.failure} />}
    </div>
  );
}

/**
 * Says what somebody says yes to with the button, and leads to both texts. It stands below all buttons of the screen, and
 * only while the button is there.
 */
export function FirstSmallPrint(): ReactNode {
  const view = useProfile();
  const hasWords = useOpenedWords();
  const hasButton =
    view.isSignedIn !== true && !(view.isSignedIn === false && view.invitation !== "none");
  return hasWords && hasButton ? <SmallPrint /> : null;
}

function SmallPrint(): ReactNode {
  const say = useWords(openedWords);
  const [language] = useLanguage();
  return (
    <div className="profile-print">
      <p>{say("first.agree")}</p>
      <div className="profile-links">
        <TextLink href={textPagePath("terms", language)}>{say("first.terms")}</TextLink>
        <TextLink href={privacyPath(language)}>{say("first.privacy")}</TextLink>
      </div>
    </div>
  );
}
