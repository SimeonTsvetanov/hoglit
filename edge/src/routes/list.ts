// The list of routes. A route that is not here does not exist: its line is its build switch.
//
// To add a route: one file in this folder, its line in ROUTES, and a sample in edge/test/support/route-bench.ts.
// `pnpm new:piece server-route <name>` drafts all three; `pnpm test` then runs the route kit on it.
//
// The first route that writes also brings a method and a body to `route.ts`; its method and `Content-Type` to
// `appOriginOnly` in `create-server.ts`; the real methods to the refusal METHOD_NOT_ALLOWED; a refusal with 415 for a
// wrong content type; and a promise to the kit: another reader's record stays as it was.
import type { ServerRoute } from "../route.ts";
import { profileRecordRoute } from "./profile-record.ts";

/** Every route of the server. */
export const ROUTES: readonly ServerRoute[] = [profileRecordRoute];
