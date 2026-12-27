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
  /** The number under which Google knows our app. Public. Missing until sign-in is switched on. */
  readonly GOOGLE_CLIENT_ID?: string;
  /** How many readers may have a profile, or `all`. Whoever signs in first gets a place. */
  readonly MOST_READERS?: string;
  /**
   * The key that scrambles account numbers. A secret of the Worker, never in the repository or the database.
   *
   * It must never change: with another key every reader would be somebody else and find an empty profile.
   */
  readonly ACCOUNT_KEY?: string;
  /** The word that lets a new reader in while `MOST_READERS` is a number. A secret of the Worker. Without it nobody new comes in. */
  readonly INVITE_CODE?: string;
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

/** The shortest key that is accepted: 32 random bytes in base64url have 43 letters. */
const SHORTEST_ACCOUNT_KEY = 43;

/** More readers than there are people. SQLite knows no `Infinity`. */
const MOST_EVER = 100_000_000_000;

/** What sign-in needs from the environment. */
export interface SignInSettings {
  readonly clientId: string;
  readonly accountKey: string;
  /** How many may have a profile. */
  readonly mostReaders: number;
  /** The invitation that a new reader has to know. Empty when none is set: then nobody new comes in. */
  readonly invitation: string;
}

/**
 * Reads what sign-in needs.
 *
 * @throws {@link Error} when a part is missing or the key is short. Nobody can sign in then; a short key that is accepted
 * would be noticed by nobody. The message never holds the key.
 */
export function signInSettings({
  GOOGLE_CLIENT_ID: clientId = "",
  ACCOUNT_KEY: accountKey = "",
  MOST_READERS: most = "",
  INVITE_CODE: invitation = "",
}: Environment): SignInSettings {
  if (!clientId.endsWith(".apps.googleusercontent.com")) {
    throw new Error("GOOGLE_CLIENT_ID is not the number of an app at Google.");
  }
  if (accountKey.length < SHORTEST_ACCOUNT_KEY) {
    throw new Error("ACCOUNT_KEY is missing or shorter than 32 random bytes in base64url.");
  }
  if (most !== "all" && !/^\d{1,6}$/.test(most)) {
    throw new Error("MOST_READERS is neither a number nor `all`.");
  }
  if (most === "all") {
    return { clientId, accountKey, mostReaders: MOST_EVER, invitation: "nobody needs one" };
  }
  return { clientId, accountKey, mostReaders: Number(most), invitation };
}
