// What `edge/wrangler.jsonc` says about the server. The file has the form of Cloudflare's own tool, so that the server can be
// tried on a computer with that tool; here it is read, so that what is tried and what is published are the same.
import { join } from "node:path";
import ts from "typescript";
import { z } from "zod";

const CONFIGURATION = z.object({
  main: z.string(),
  compatibility_date: z.string(),
  workers_dev: z.literal(false),
  preview_urls: z.literal(false),
  observability: z.object({ enabled: z.boolean() }),
  vars: z.record(z.string(), z.string()),
  triggers: z.object({ crons: z.array(z.string()) }),
  d1_databases: z.tuple([
    z.object({
      binding: z.string(),
      database_name: z.string(),
      migrations_dir: z.string(),
      jurisdiction: z.literal("eu"),
    }),
  ]),
  ratelimits: z.array(
    z.object({
      name: z.string(),
      namespace_id: z.string(),
      simple: z.object({ limit: z.number(), period: z.number() }),
    }),
  ),
});

/** The configuration of the server, with the names that Cloudflare's tool gives to its parts. */
export type ServerConfiguration = z.infer<typeof CONFIGURATION>;

/**
 * Reads the configuration.
 *
 * @param folder - The folder `edge/`, as a full path.
 */
export function readConfiguration(folder: string): ServerConfiguration {
  // TypeScript reads it: it already knows JSON with comments.
  const { config } = ts.readConfigFile(join(folder, "wrangler.jsonc"), (path) =>
    ts.sys.readFile(path),
  ) as { config?: unknown }; // because TypeScript says `any`, and the shape is looked at in the next line
  return CONFIGURATION.parse(config);
}
