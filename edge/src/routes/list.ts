// The list of routes. A route that is not here does not exist: its line is its build switch.
//
// To add a route: one file in this folder, its line in ROUTES, and a sample in edge/test/support/route-bench.ts.
// `pnpm new:piece server-route <name>` drafts all three; `pnpm test` then runs the route kit on it.
//
// Addresses that change something are in ACTIONS (`action.ts`). The first that changes a reader's own records brings the
// reader to it, and a promise to the kit: another reader's record stays as it was.
import type { OpenAction } from "../action.ts";
import type { ServerRoute } from "../route.ts";
import { createGoogleKeys } from "../signing-in/google-keys.ts";
import { profileRecordRoute } from "./profile-record.ts";
import { createSignInAction } from "./sign-in.ts";
import { signOutAction } from "./sign-out.ts";

const now = (): number => Date.now();
const keysOfGoogle = createGoogleKeys({ fetch: (address) => fetch(address), now });

/** Every address that is read. */
export const ROUTES: readonly ServerRoute[] = [profileRecordRoute];

/** Every address that changes something. */
export const ACTIONS: readonly OpenAction[] = [
  createSignInAction({ keysOfGoogle, now }),
  signOutAction,
];
