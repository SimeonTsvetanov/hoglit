// The public keys with which Google signs. They change now and then, so they are asked for and kept for a while.
import type { HonoJsonWebKey } from "hono/utils/jwt/jws";
import * as z from "zod/mini";

/** Where Google puts them: `jwks_uri` in https://accounts.google.com/.well-known/openid-configuration. */
const ADDRESS = "https://www.googleapis.com/oauth2/v3/certs";

/** How long the keys are kept when Google does not say. */
const USUAL_SECONDS = 60 * 60;
/** The longest they are kept, whatever Google says: a key that was taken back must not live on here. */
const LONGEST_SECONDS = 24 * 60 * 60;

const keyList = z.object({
  keys: z.array(z.looseObject({ kid: z.string(), kty: z.string(), n: z.string(), e: z.string() })),
});

/** Gives the keys that are valid now. */
export type KeySource = () => Promise<readonly HonoJsonWebKey[]>;

/** What the keys are asked with. A test gives its own two. */
interface KeyTools {
  readonly fetch: (address: string) => Promise<Response>;
  /** The time in milliseconds. */
  readonly now: () => number;
}

/** Reads from `Cache-Control` for how many seconds an answer may be kept. */
function secondsToKeep(answer: Response): number {
  const named = /(?:^|[\s,])max-age=(\d+)/.exec(answer.headers.get("Cache-Control") ?? "")?.[1];
  return Math.min(named === undefined ? USUAL_SECONDS : Number(named), LONGEST_SECONDS);
}

/**
 * Makes a source of Google's keys that asks for them once and again when they have become old.
 *
 * @remarks
 * What it keeps is only a copy: a server that starts again asks again. Google names a new key some time before it signs
 * with it, so keys that are not old hold every key in use.
 *
 * The source throws when Google gives no keys. Nobody can sign in then, and nobody gets in either.
 */
export function createGoogleKeys({ fetch, now }: KeyTools): KeySource {
  let kept: { readonly keys: readonly HonoJsonWebKey[]; readonly until: number } | undefined;
  return async () => {
    if (kept !== undefined && now() < kept.until) return kept.keys;
    const answer = await fetch(ADDRESS);
    if (!answer.ok) throw new Error(`Google gave no keys: status ${String(answer.status)}.`);
    const { keys } = z.parse(keyList, await answer.json());
    kept = { keys, until: now() + secondsToKeep(answer) * 1000 };
    return keys;
  };
}
