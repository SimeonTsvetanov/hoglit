// The address with `www` before it. Whoever types it is led to the one without, so that each page has one address only:
// search engines would take two for two websites. The files of the website know no other host, so a small Worker does it.
import { z } from "zod";
import { ExpectedFailure } from "../../shared/expected-failure.ts";
import { type AskCloudflare, describeError, type Fetch } from "../ask-cloudflare.ts";
import { attachDomain, closeWorkersDev } from "../cloudflare.ts";
import type { Difference } from "../live-check.ts";
import { type Clock, lookAgain } from "../look-again.ts";
import { COMPATIBILITY_DATE, WWW_WORKER_NAME } from "../target.ts";

/** What the address with `www` is made with. */
export interface WwwPublication {
  readonly ask: AskCloudflare;
  readonly fetch: Fetch;
  readonly clock: Clock;
  /** Where the website stands: `https://example.com/`. */
  readonly siteAddress: string;
  readonly say: (line: string) => void;
}

const MODULE = "www.js";
/** Asked for as a proof: the path and the question behind it have to stay. */
const PROBE = "/help/?a=1";
const REQUEST_LIMIT_MS = 10_000;

/** Returns the whole program of the Worker. */
export function writeWwwModule(siteAddress: string): string {
  return `export default {
  fetch(request) {
    const { pathname, search } = new URL(request.url);
    return Response.redirect(${JSON.stringify(new URL(siteAddress).origin)} + pathname + search, 301);
  },
};
`;
}

/**
 * Makes sure that the address with `www` leads to the website. When it does already, nothing is sent.
 *
 * @throws {@link ExpectedFailure} when Cloudflare refuses, or the address still leads elsewhere after that.
 */
export async function settleWww(publication: WwwPublication): Promise<void> {
  const { ask, clock, siteAddress, say } = publication;
  const look = (): Promise<readonly Difference[]> => findWwwProblem(publication);
  if ((await look()).length === 0) return;
  const body = new FormData();
  body.append(
    "metadata",
    JSON.stringify({ main_module: MODULE, compatibility_date: COMPATIBILITY_DATE }),
  );
  const type = "application/javascript+module";
  body.append(MODULE, new File([writeWwwModule(siteAddress)], MODULE, { type }));
  const path = `/scripts/${WWW_WORKER_NAME}`;
  await ask({ purpose: "publish what leads from www", method: "PUT", path, body }, z.unknown());
  await closeWorkersDev(ask, WWW_WORKER_NAME);
  await attachDomain(ask, wwwOf(siteAddress).hostname, WWW_WORKER_NAME);
  const [problem] = await lookAgain(look, clock);
  if (problem !== undefined) {
    throw new ExpectedFailure(
      `${problem.address} ${problem.problem}. The website itself is live. Publish it again in some minutes: a new address ` +
        "may have to wait for its certificate.",
    );
  }
  say(`${wwwOf(siteAddress).origin} leads to ${siteAddress}`);
}

/** Asks the live address, and says what is wrong: nothing, or one problem. */
async function findWwwProblem({
  fetch,
  siteAddress,
}: WwwPublication): Promise<readonly Difference[]> {
  const address = new URL(PROBE, wwwOf(siteAddress)).href;
  const wanted = new URL(PROBE, siteAddress).href;
  try {
    const signal = AbortSignal.timeout(REQUEST_LIMIT_MS);
    const { status, headers } = await fetch(address, { redirect: "manual", signal });
    const target = headers.get("Location");
    if (status === 301 && target === wanted) return [];
    const problem = `answered HTTP ${String(status)} and led to ${target ?? "nothing"}, not to ${wanted}`;
    return [{ address, problem }];
  } catch (error) {
    return [{ address, problem: `did not answer: ${describeError(error)}` }];
  }
}

function wwwOf(siteAddress: string): URL {
  const address = new URL(siteAddress);
  address.hostname = `www.${address.hostname}`;
  return address;
}
