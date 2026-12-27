// The list of routes. A route that is not here does not exist: its line is its build switch.
//
// To add a route: one file in this folder, its line in ROUTES, and a sample in edge/test/support/route-bench.ts.
// `pnpm new:piece server-route <name>` drafts all three; `pnpm test` then runs the route kit on it.
//
// Addresses that do something are in ACTIONS (`action.ts`). Those for readers are tried in
// edge/test/profile/actions.test.ts: a stranger is refused, and another reader's records stay as they were.
import type { ServerAction } from "../action.ts";
import type { ServerRoute } from "../route.ts";
import { createGoogleKeys } from "../signing-in/google-keys.ts";
import { createDeleteAction, createExchangeAction, readProfileAction } from "./profile-actions.ts";
import { profileRecordRoute } from "./profile-record.ts";
import { createSignInAction } from "./sign-in.ts";
import { signOutAction, signOutEverywhereAction } from "./sign-out.ts";

const now = (): number => Date.now();
const keysOfGoogle = createGoogleKeys({ fetch: (address) => fetch(address), now });

/** Every address that is read. */
export const ROUTES: readonly ServerRoute[] = [profileRecordRoute];

/** Every address that does something. */
export const ACTIONS: readonly ServerAction[] = [
  createSignInAction({ keysOfGoogle, now }),
  signOutAction,
  signOutEverywhereAction,
  createExchangeAction(now),
  readProfileAction,
  createDeleteAction(now),
];
