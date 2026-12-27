// Whether the reader is signed in, and how the last thing went that the profile did. One for the whole app: the shelf, the screen
// and the listeners all look at the same.
import { createSubscribers, type Failure, type ModuleContext } from "@app/core/contracts";
import { type IdentityProof, identityPort } from "@app/platform/identity";
import { openProfile, type Profile, SERVER } from "@app/platform/profile";
import { storagePort } from "@app/platform/storage";
import { useSyncExternalStore } from "react";
import { takeBookListBack } from "./book-list.ts";

/** What the reader sees of the profile. */
export interface ProfileView {
  /** `undefined` until the storage has answered. */
  readonly isSignedIn: boolean | undefined;
  /** `"signingIn"` until the first catching up is over; `"catchingUp"`, `"signingOut"` and `"deleting"` as they say. */
  readonly doing: "nothing" | "signingIn" | "catchingUp" | "signingOut" | "deleting";
  readonly failure: Failure | undefined;
  /** How many records have come from another device since the app was started. The app shows them when it begins anew. */
  readonly arrived: number;
  /** The reader has just deleted the profile. */
  readonly isDeleted: boolean;
  /** A new profile needs an invitation for now: `"asked"` for its code, or what was written was the `"wrong"` one. */
  readonly invitation: "none" | "asked" | "wrong";
}

let view: ProfileView = {
  isSignedIn: undefined,
  doing: "nothing",
  failure: undefined,
  arrived: 0,
  isDeleted: false,
  invitation: "none",
};
const subscribers = createSubscribers((cause) => {
  console.error("A function that follows the profile failed. Repair it:", cause);
});

function show(change: Partial<ProfileView>): void {
  view = { ...view, ...change };
  subscribers.callAll();
}

let opened: Profile | undefined;
/** There is one profile, because it remembers what the server has refused since the start. */
const profileOf = (context: ModuleContext): Profile =>
  (opened ??= openProfile(context.contextOf("platform.profile"), SERVER));

/** Returns what there is to show, and draws the component again when that changes. */
export function useProfile(): ProfileView {
  return useSyncExternalStore(subscribers.add, () => view);
}

/** Looks whether somebody is signed in. */
export async function lookUp(context: ModuleContext): Promise<void> {
  if (view.isSignedIn !== undefined) return;
  const signedIn = await profileOf(context).isSignedIn();
  show(signedIn.ok ? { isSignedIn: signedIn.value } : { failure: signedIn.error });
}

/**
 * Takes the answer that the page has come back with from Google, when there is one, and goes on where the reader left.
 *
 * @returns Whether there was an answer.
 */
export async function goOnAfterGoogle(context: ModuleContext): Promise<boolean> {
  const answer = await context.bodyOf(identityPort).takeAnswer();
  if (answer === undefined) return false;
  if (answer.ok) await signInWith(context, answer.value);
  else show({ failure: answer.error });
  return true;
}

/** Lets the reader choose an account. On the web the page leaves here, and `goOnAfterGoogle` goes on. */
export async function signIn(context: ModuleContext): Promise<void> {
  if (view.doing !== "nothing") return;
  show({ doing: "signingIn", failure: undefined, isDeleted: false });
  const answer = await context.bodyOf(identityPort).ask();
  if (answer.ok && answer.value !== undefined) await signInWith(context, answer.value);
  else show({ doing: "nothing", failure: answer.ok ? undefined : answer.error });
}

/** The proof of somebody who is asked for the invitation. It is kept nowhere else and good for an hour, so nobody goes to Google twice. */
let waiting: IdentityProof | undefined;

async function signInWith(
  context: ModuleContext,
  proof: IdentityProof,
  invitation?: string,
): Promise<void> {
  show({ doing: "signingIn", failure: undefined, isDeleted: false });
  const signedIn = await profileOf(context).signIn(proof, invitation);
  waiting = undefined;
  if (signedIn.ok) {
    show({ isSignedIn: true, doing: "nothing", invitation: "none" });
    await catchUp(context);
    return;
  }
  const { code } = signedIn.error;
  if (code === "SIGN_IN_INVITED_ONLY") {
    waiting = proof;
    show({ doing: "nothing", invitation: invitation === undefined ? "asked" : "wrong" });
  } else if (code === "SERVER_NOT_REACHED" && invitation !== undefined) {
    waiting = proof; // what was written stands there, and can be sent once more
    show({ doing: "nothing", failure: signedIn.error });
  } else show({ doing: "nothing", invitation: "none", failure: signedIn.error });
}

/** Goes on with the code that the reader has written. */
export async function joinInvited(context: ModuleContext, code: string): Promise<void> {
  if (waiting !== undefined && view.doing === "nothing") await signInWith(context, waiting, code);
}

/** The reader has no invitation, or does not want a profile after all. */
export function leaveInvitation(): void {
  waiting = undefined;
  show({ invitation: "none", failure: undefined });
}

/** Tells of a failure, which may also have ended the sign-in. */
const showFailure = (failure: Failure): void => {
  const isEnded = failure.code === "SIGN_IN_ENDED";
  show({ doing: "nothing", failure, ...(isEnded && { isSignedIn: false }) });
};

/** How often somebody has asked while the profile was busy: so it learns whether something has changed meanwhile. */
let askedAgain = 0;

/** Makes this device and the server the same. Asked while it runs, it runs once more afterwards. */
export async function catchUp(context: ModuleContext): Promise<void> {
  if (view.isSignedIn !== true) return;
  if (view.doing !== "nothing") {
    askedAgain += 1;
    return;
  }
  let asked: number;
  do {
    asked = askedAgain;
    show({ doing: "catchingUp" });
    // First, so that a list of books from an earlier version is neither sent again nor taken in.
    const tidied = await takeBookListBack(context.bodyOf(storagePort));
    const caughtUp = tidied.ok ? await profileOf(context).catchUp() : tidied;
    if (caughtUp.ok) {
      // Another window at the same work needs no word: it brings everything in for this one too.
      const arrived = caughtUp.value === "elsewhere" ? 0 : caughtUp.value.arrived;
      show({ doing: "nothing", failure: undefined, arrived: view.arrived + arrived });
    } else showFailure(caughtUp.error);
  } while (asked !== askedAgain);
}

/** Signs this device out, or every one of the reader. */
export async function signOut(context: ModuleContext, which: "this" | "all"): Promise<void> {
  if (view.doing !== "nothing") return;
  show({ doing: "signingOut", failure: undefined });
  const profile = profileOf(context);
  const out = await (which === "this" ? profile.signOut() : profile.signOutEverywhere());
  if (out.ok) show({ doing: "nothing", isSignedIn: false });
  else showFailure(out.error);
}

/** Deletes the profile on the server. Everything on this device stays. */
export async function deleteProfile(context: ModuleContext): Promise<void> {
  if (view.doing !== "nothing") return;
  show({ doing: "deleting", failure: undefined });
  const deleted = await profileOf(context).deleteProfile();
  if (deleted.ok) show({ doing: "nothing", isSignedIn: false, isDeleted: true });
  else showFailure(deleted.error);
}

/** Puts away what the shelf said. */
export function forgetNews(): void {
  show({ failure: undefined, arrived: 0 });
}

/** Everything that the server holds about the reader, as the text of a file. */
export async function readMyData(context: ModuleContext): Promise<string | Failure> {
  const held = await profileOf(context).readEverything();
  if (!held.ok) return held.error;
  const about = held.value.find((part) => part.about !== undefined)?.about;
  const records = held.value.flatMap((part) => part.records);
  return JSON.stringify({ about, records }, undefined, 2);
}
