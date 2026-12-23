// The live address of the fake Cloudflare. It reads the rules for headers from the text that was published, so a rule that is
// written wrongly has no effect here either.
import { type Account, findShown } from "./fake-account.ts";

const DEFAULT_CACHING = "public, max-age=0, must-revalidate";
/** What the real edge wrote into the page on 2026-12-23. */
const ANALYTICS = '<script src="https://static.cloudflareinsights.com/beacon.min.js"></script>';
/** As the real edge sent it with every answer until 2026-12-23. */
const NETWORK_ERROR_LOGGING = '{"report_to":"cf-nel","success_fraction":0.0,"max_age":604800}';

/** Answers as the address does for a reader. */
export function answerLive(request: Request, account: Account): Response {
  const { protocol, hostname, pathname } = new URL(request.url);
  const { domain, faults, files } = account;
  // Nothing stands at an address that was not attached.
  if (domain?.hostname !== hostname) throw new TypeError("fetch failed");
  if (protocol === "http:") {
    return new Response(null, {
      status: 301,
      headers: { Location: `https://${hostname}${pathname}` },
    });
  }
  const version = findShown(account);
  const headers = readHeaders(version?.headersText ?? "", pathname);
  if (faults.logsNetworkErrors === true) headers.set("NEL", NETWORK_ERROR_LOGGING);
  const path = pathname === "/" ? "/index.html" : pathname;
  const hash = version?.manifest[path]?.hash;
  if (hash === undefined) return new Response(null, { status: 404, headers });
  const file = files.get(hash);
  // As seen on 2026-12-23: a hash that is too short was taken without a word, and this is what became of it.
  if (file === undefined || hash.length !== 32 || faults.brokenFile === path) {
    return new Response(null, { status: 500 });
  }
  headers.set("Content-Type", file.contentType);
  if (!headers.has("Cache-Control")) headers.set("Cache-Control", DEFAULT_CACHING);
  if (!writesAnalytics(request, headers, faults.analytics)) {
    return new Response(Buffer.from(file.content), { headers });
  }
  return new Response(`${Buffer.from(file.content).toString()}${ANALYTICS}`, { headers });
}

/** Only for what looks like a browser that opens a page, which is why a plain request did not notice it. */
function writesAnalytics(
  request: Request,
  answer: Headers,
  analytics: Account["faults"]["analytics"],
): boolean {
  if (analytics === undefined) return false;
  const isForbidden = answer.get("Cache-Control")?.includes("no-transform") === true;
  return (
    (analytics === "always" || !isForbidden) &&
    answer.get("Content-Type")?.startsWith("text/html") === true &&
    request.headers.get("Accept")?.includes("text/html") === true &&
    request.headers.get("Sec-Fetch-Dest") === "document" &&
    request.headers.get("User-Agent")?.startsWith("Mozilla/") === true
  );
}

/** Reads a `_headers` text. `append` joins a header that two rules name with a comma, as Cloudflare does. */
function readHeaders(text: string, address: string): Headers {
  const headers = new Headers();
  let isOurs = false;
  for (const line of text.split("\n")) {
    const [, name, value] = /^\s+([^:\s]+): (.*)$/.exec(line) ?? [];
    if (name !== undefined && value !== undefined) {
      if (isOurs) headers.append(name, value);
    } else if (line !== "") {
      isOurs = line.endsWith("*") ? address.startsWith(line.slice(0, -1)) : line === address;
    }
  }
  return headers;
}
