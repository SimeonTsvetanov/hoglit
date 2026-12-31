// What the server sends with every file of the app: the orders that a page cannot give by itself, and how long a browser
// may keep a file. `pnpm publish:app` hands them to Cloudflare, and its live check demands them from the live address.
import { NOT_KEPT_NOTE } from "./addresses.ts";
import { WORKER_POLICY } from "./security-policy.ts";

/** Header name → value. */
export type HeaderValues = Readonly<Record<string, string>>;

/** The headers of one address, or of all that begin alike. */
export interface HeaderRule {
  /** An address of the app, such as `/`, or the beginning of many with a `*` at its end: `/assets/*`. */
  readonly pattern: string;
  readonly headers: HeaderValues;
}

/**
 * Asks search engines not to list the app before it is finished (`docs/DECISIONS.md`, 2026-12-23).
 *
 * The launch is one edit: take out this constant, its line in {@link HEADER_RULES} and the test that names it.
 */
const UNTIL_THE_LAUNCH: HeaderValues = { "X-Robots-Tag": "noindex" };

/**
 * What Cloudflare itself sends with a file that no rule of ours names: ask before every use whether it is still the same
 * (https://developers.cloudflare.com/workers/static-assets/headers/, "Default headers").
 *
 * That is right for `service-worker.js`, `load-again.js`, `signed-in.js`, `manifest.webmanifest`, `third-party-licenses.txt` and the icons,
 * whose names never change: a new version reaches the reader at the next question, and an unchanged file costs only that
 * question. So they get no rule of their own. For the service worker it hardly matters: a browser looks for a new one
 * without its cache (`updateViaCache` is `imports` unless `register` says otherwise). The live check demands the value, so
 * that we notice when the default changes.
 */
const CLOUDFLARE_DEFAULT_CACHING = "public, max-age=0, must-revalidate";

/**
 * `no-cache`: the page names the files of one version, so a browser may not show an old one unasked. `no-transform`:
 * Cloudflare then leaves the page as we built it. Without it, its edge wrote an analytics script into the page. For a page
 * that everybody keeps this would be worse: it no longer fits its hash, and no device could keep the app any more.
 */
const PAGE_CACHING: HeaderValues = { "Cache-Control": "no-cache, no-transform" };

/**
 * The rules. When two match an address, both hold; but Cloudflare joins a header that both name into one value with a
 * comma, so `Cache-Control` stands only in rules that never meet.
 */
export const HEADER_RULES: readonly HeaderRule[] = [
  {
    pattern: "/*",
    headers: {
      // The page carries its own policy, which is stricter in one word, and a browser keeps both: this one is for the workers, which
      // go by the header alone. Only a header can say who may show the app in a frame: nobody.
      "Content-Security-Policy": `${WORKER_POLICY}; frame-ancestors 'none'`,
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
      "Cross-Origin-Opener-Policy": "same-origin",
      // For this address alone. `includeSubDomains` and `preload` would also bind what else stands on the domain.
      "Strict-Transport-Security": "max-age=31536000",
      ...UNTIL_THE_LAUNCH,
    },
  },
  { pattern: "/", headers: PAGE_CACHING },
  { pattern: "/index.html", headers: PAGE_CACHING },
  { pattern: "/privacy/*", headers: PAGE_CACHING },
  { pattern: "/terms/*", headers: PAGE_CACHING },
  { pattern: "/delete-profile/*", headers: PAGE_CACHING },
  { pattern: `${NOT_KEPT_NOTE}*`, headers: PAGE_CACHING },
  { pattern: "/404", headers: PAGE_CACHING }, // Cloudflare names a page without its ending
  { pattern: "/signed-in", headers: PAGE_CACHING },
  {
    // The name of such a file holds a hash of its content: another content is another file.
    pattern: "/assets/*",
    headers: { "Cache-Control": "public, max-age=31536000, immutable" },
  },
  // The Android app fetches our voices from here, and to a browser it is another address. They are public, and nobody is named with them.
  { pattern: "/voices/*", headers: { "Access-Control-Allow-Origin": "*" } },
];

/**
 * Returns the rules as the text of a `_headers` file, the form in which Cloudflare takes them.
 *
 * It is never written into the build: the service worker keeps every built file, and Cloudflare does not hand this one out,
 * so no installation would succeed. Rules of the format:
 * https://developers.cloudflare.com/workers/static-assets/headers/, "Attach a header".
 */
export function writeHeadersText(): string {
  return HEADER_RULES.map(({ pattern, headers }) => {
    const lines = Object.entries(headers).map(([name, value]) => `  ${name}: ${value}`);
    return `${[pattern, ...lines].join("\n")}\n`;
  }).join("\n");
}

/** Returns every header that a file at this address has to arrive with. */
export function headersOf(address: string): HeaderValues {
  return Object.assign(
    { "Cache-Control": CLOUDFLARE_DEFAULT_CACHING },
    ...rulesFor(address).map(({ headers }) => headers),
  ) as HeaderValues; // because `Object.assign` of a list has no type of its own
}

/** Returns the rules that hold for an address. */
export function rulesFor(address: string): readonly HeaderRule[] {
  return HEADER_RULES.filter(({ pattern }) =>
    pattern.endsWith("*") ? address.startsWith(pattern.slice(0, -1)) : address === pattern,
  );
}
