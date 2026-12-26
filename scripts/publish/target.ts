// Where the app is published. Nothing here is a secret or belongs to a person: the two settings that do come from outside
// (settings.ts).
import { APP, type AppFacts, type WebAddress } from "../../app.config.ts";
import { ExpectedFailure } from "../shared/expected-failure.ts";

/**
 * What the app is called among the Workers of the Cloudflare account.
 *
 * It may carry the product's name, unlike a package scope, a storage key or a module id: nothing of a reader hangs on it.
 * With another name the next publication makes another Worker, and the address has to be moved to it by hand.
 */
export const WORKER_NAME = "hoglit-app";

/**
 * What our server is called there. The binding of its database and its secret hang on this name: under another one the
 * server would begin without both.
 */
export const SERVER_WORKER_NAME = "hoglit-server";

/**
 * Which behaviour of Cloudflare's runtime the Worker counts on. It has no code of its own, so the day matters little; but
 * it is fixed, so that a publication changes only what a commit changed.
 */
export const COMPATIBILITY_DATE = "2026-12-17";

/**
 * Returns the address of the web app from the facts file.
 *
 * @throws {@link ExpectedFailure} when the facts name none.
 */
export function readAppAddress(facts: Pick<AppFacts, "platforms"> = APP): WebAddress {
  const address = facts.platforms.find(({ id }) => id === "web")?.address;
  if (address !== undefined) return address;
  throw new ExpectedFailure(
    'The web app has no address: give the platform "web" its `address` in app.config.ts.',
  );
}
