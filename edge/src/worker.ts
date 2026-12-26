// The program Cloudflare starts ("main" in wrangler.jsonc), and the one place that chooses how a reader is recognised.
import { createServer } from "./create-server.ts";
import { ACTIONS, ROUTES } from "./routes/list.ts";
import { createSessionCheck } from "./signing-in/session-check.ts";

const worker = createServer({
  signIn: createSessionCheck(() => Date.now()),
  routes: ROUTES,
  actions: ACTIONS,
});

// eslint-disable-next-line no-restricted-syntax -- Cloudflare calls the default export of this file and no other name.
export default worker;
