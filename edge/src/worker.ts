// The program Cloudflare starts ("main" in wrangler.jsonc), and the one place that chooses how a reader is recognised.
import { createServer } from "./create-server.ts";
import type { Environment } from "./environment.ts";
import { forgetOld } from "./profile/index.ts";
import { ACTIONS, ROUTES } from "./routes/list.ts";
import { createSessionCheck } from "./signing-in/session-check.ts";

const server = createServer({
  signIn: createSessionCheck(() => Date.now()),
  routes: ROUTES,
  actions: ACTIONS,
});

const worker = {
  fetch: server.fetch,
  /** Cloudflare calls it at the times of `triggers` in wrangler.jsonc. */
  scheduled: (_when: unknown, { DATABASE: database }: Environment): Promise<void> =>
    forgetOld(database, Date.now()),
};

// eslint-disable-next-line no-restricted-syntax -- Cloudflare calls the default export of this file and no other name.
export default worker;
