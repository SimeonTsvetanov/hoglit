// Reads wrangler.jsonc for the tests, so that they try the numbers that ship and not a copy of them.
import { fileURLToPath } from "node:url";
import ts from "typescript";
import * as z from "zod/mini";

const PATH = fileURLToPath(new URL("../../wrangler.jsonc", import.meta.url));

const wranglerConfig = z.looseObject({
  name: z.string(),
  main: z.string(),
  vars: z.object({
    ALLOWED_ORIGINS: z.string(),
    GOOGLE_CLIENT_ID: z.string(),
    MOST_READERS: z.string(),
  }),
  triggers: z.object({ crons: z.array(z.string()) }),
  d1_databases: z.tuple([
    z.looseObject({ binding: z.string(), migrations_dir: z.string(), jurisdiction: z.string() }),
  ]),
  ratelimits: z.tuple([
    z.looseObject({
      name: z.string(),
      simple: z.object({ limit: z.number(), period: z.number() }),
    }),
  ]),
});

/** The configuration of the Worker. TypeScript reads it: it already knows JSON with comments. */
export const WRANGLER_CONFIG = z.parse(
  wranglerConfig,
  ts.readConfigFile(PATH, (path) => ts.sys.readFile(path)).config,
);
