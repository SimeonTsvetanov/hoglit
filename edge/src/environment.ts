// What Cloudflare hands the server with every request. The names are those of wrangler.jsonc.
import type { Database } from "./database.ts";

/** Counts requests by a key. The limit itself is in wrangler.jsonc. */
export interface RateLimiter {
  /** Counts one request. `success` is `false` when the key has used up its limit. */
  readonly limit: (request: { readonly key: string }) => Promise<{ readonly success: boolean }>;
}

/** The bindings and variables of the Worker. */
export interface Environment {
  readonly DATABASE: Database;
  readonly RATE_LIMITER: RateLimiter;
  /** The origins whose pages may read the answers, separated by one space. Missing when the configuration is wrong. */
  readonly ALLOWED_ORIGINS?: string;
}

const LOCAL_HOSTS: readonly string[] = ["localhost", "127.0.0.1"];

/** An origin exactly as a browser sends it: no path and no slash at the end. */
function isOrigin(text: string): boolean {
  // A URL may hold `*` in its host, but no browser sends one: the entry would look right and let nobody in.
  if (text.includes("*") || !URL.canParse(text)) return false;
  const { origin, protocol, hostname } = new URL(text);
  const isLocal = protocol === "http:" && LOCAL_HOSTS.includes(hostname);
  return origin === text && (protocol === "https:" || isLocal);
}

/**
 * Reads the variable `ALLOWED_ORIGINS`: the origins whose pages may read the answers.
 *
 * @throws {@link Error} when the variable is missing or holds anything but exact origins. The server then answers no
 * request at all, which is noticed; a skipped mistake would not be.
 */
export function allowedOrigins(text: string | undefined): readonly string[] {
  const origins = text?.split(" ") ?? [];
  if (origins.length > 0 && origins.every(isOrigin)) return origins;
  throw new Error(
    `ALLOWED_ORIGINS is ${JSON.stringify(text)}, which is not a list of origins. ` +
      `Write exact origins such as https://app.example.com, separated by one space, in edge/wrangler.jsonc or ` +
      `edge/.dev.vars; http:// is accepted for this computer only.`,
  );
}
