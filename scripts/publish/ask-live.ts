// How the live address is asked: plainly as our service worker asks, or as a browser that opens a page. The live check and
// the fingerprints both ask through here.
import { describeError, type Fetch } from "./ask-cloudflare.ts";
import type { Target } from "./target.ts";

/** What is published, as a reader reaches it. */
export interface LiveTarget {
  readonly target: Target;
  readonly fetch: Fetch;
}

/** What to ask for, and as whom. */
export interface Question {
  /** From the root of the address: `/icon.svg`. A whole address, `http://…`, is asked as it is. */
  readonly address: string;
  readonly asBrowser: boolean;
}

/** What an address answered. */
export interface LiveAnswer {
  readonly status: number;
  readonly headers: Headers;
  readonly content: Uint8Array;
}

/** The longest an answer may take. With the time that look-again.ts allows it makes the limit of the job in publish.yml. */
const REQUEST_LIMIT_MS = 10_000;

/**
 * What a browser says when a person opens the page. Cloudflare's edge wrote a script into the page only for such a request;
 * a plain one got the page as built (seen on 2026-12-23).
 *
 * `Sec-Fetch-Mode: navigate` is missing: Node's `fetch` always writes `cors` there.
 */
const AS_A_BROWSER: Readonly<Record<string, string>> = {
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Sec-Fetch-Dest": "document",
  "Sec-Fetch-Site": "none",
  "Upgrade-Insecure-Requests": "1",
  "User-Agent":
    "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36",
};

/** Returns the answer of an address, or the words for its silence. */
export async function askLive(
  { target, fetch }: LiveTarget,
  { address, asBrowser }: Question,
): Promise<LiveAnswer | string> {
  try {
    const answer = await fetch(new URL(address, target.address), {
      headers: asBrowser ? AS_A_BROWSER : {},
      redirect: "manual", // because a file that is led elsewhere is not where the app looks for it
      signal: AbortSignal.timeout(REQUEST_LIMIT_MS),
    });
    const content = new Uint8Array(await answer.arrayBuffer());
    return { status: answer.status, headers: answer.headers, content };
  } catch (error) {
    return `did not answer: ${describeError(error)}`;
  }
}
