// The program Cloudflare starts ("main" in wrangler.jsonc), and the one place that chooses how a reader is recognised.
import { createServer } from "./create-server.ts";
import { ROUTES } from "./routes/index.ts";
import { NOBODY_SIGNED_IN } from "./sign-in.ts";

// TODO(wave 6): the check of a Google or Apple sign-in takes the place of NOBODY_SIGNED_IN.
const worker = createServer({ signIn: NOBODY_SIGNED_IN, routes: ROUTES });

// eslint-disable-next-line no-restricted-syntax -- Cloudflare calls the default export of this file and no other name.
export default worker;
