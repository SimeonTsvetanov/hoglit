// The server as it ships, with everything a reader can ask it: only Google and the clock are those of the test.
import { ACTIONS } from "../../src/routes/list.ts";
import {
  createDeleteAction,
  createExchangeAction,
  readProfileAction,
} from "../../src/routes/profile-actions.ts";
import { createSignInAction } from "../../src/routes/sign-in.ts";
import { signOutAction, signOutEverywhereAction } from "../../src/routes/sign-out.ts";
import { createSessionCheck } from "../../src/signing-in/session-check.ts";
import { CLIENT_ID, type TestGoogle } from "./google.ts";
import { startTestServer, type TestServer } from "./test-server.ts";

/** A server, and the clock that it goes by. */
export interface WholeServer {
  readonly server: TestServer;
  /** Milliseconds since 1970. A test may set it. */
  readonly clock: { now: number };
}

/** Starts it on 2027-01-01, open to everybody. */
export function startWholeServer(
  google: TestGoogle,
  environment: Readonly<Record<string, string>> = {},
): WholeServer {
  const clock = { now: Date.UTC(2027, 0, 1) };
  const now = (): number => clock.now;
  const keysOfGoogle = (): Promise<TestGoogle["keys"]> => Promise.resolve(google.keys);
  const actions = [
    createSignInAction({ keysOfGoogle, now }),
    signOutAction,
    signOutEverywhereAction,
    createExchangeAction(now),
    readProfileAction,
    createDeleteAction(now),
  ];
  if (actions.length !== ACTIONS.length) {
    throw new Error("The server has another action by now. Name it here too.");
  }
  const server = startTestServer({
    actions,
    signIn: createSessionCheck(now),
    environment: {
      GOOGLE_CLIENT_ID: CLIENT_ID,
      ACCOUNT_KEY: "k".repeat(43),
      MOST_READERS: "all",
      ...environment,
    },
  });
  return { server, clock };
}
