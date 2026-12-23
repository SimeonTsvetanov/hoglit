// The limits of one request. How many requests one caller may send is in wrangler.jsonc, because Cloudflare counts them.

/**
 * The largest body the server reads, in bytes.
 *
 * All records of one reader together were measured at 88 KB (docs/SPEC.md §5), so one request needs less.
 */
export const MAX_BODY_BYTES = 64 * 1024;

/** How long an answer may take. A first guess, to be set again when real phones ask (docs/DECISIONS.md, T-21). */
export const MAX_ANSWER_MILLISECONDS = 10_000;

/** After how many seconds a refused caller may ask again: `period` of the rate limit in wrangler.jsonc. */
export const RATE_PERIOD_SECONDS = 60;
