// The proof that a reader gets what we built. "Published" is only Cloudflare's word for it: a file can answer with an error
// after a success, and something on the way can write into the page. So every file is fetched and compared.
import { type HeaderValues, headersOf } from "@app/app/server-headers";
import { ExpectedFailure } from "../shared/expected-failure.ts";
import { askLive, type LiveAnswer, type LiveApp } from "./ask-live.ts";
import type { BuiltFile } from "./built-files.ts";
import { isPage, isSameType } from "./content-types.ts";

/** An address that is not as it should be. */
export interface Difference {
  readonly address: string;
  /** What it did: "answered HTTP 500 with 0 bytes, not 200". */
  readonly problem: string;
}

/** An address that no build has. */
const NOWHERE = "/there-is-no-such-file";

/**
 * A header that has to be gone once the build no longer sends it. After the launch a `noindex` that stayed would keep the
 * app out of every search, and all the bytes would be right.
 */
const NOT_LEFT_BEHIND = "X-Robots-Tag";

/**
 * Asks the live address for every file and for one that does not exist.
 *
 * A page is asked for twice: as the browser that opens it, and plainly as our service worker, which keeps it only when its
 * hash is right.
 *
 * @returns Everything that is not as built, in the order of the files.
 */
export async function findDifferences(
  live: LiveApp,
  files: readonly BuiltFile[],
): Promise<readonly Difference[]> {
  const pages = files.filter(({ contentType }) => isPage(contentType));
  const found = await Promise.all([
    ...pages.map((page) => compare(live, page, true)),
    ...files.map((file) => compare(live, file, false)),
    compareNowhere(live),
  ]);
  return found.filter((difference) => difference !== undefined);
}

async function compare(
  live: LiveApp,
  file: BuiltFile,
  asBrowser: boolean,
): Promise<Difference | undefined> {
  const { address } = file;
  const answer = await askLive(live, { address, asBrowser });
  const problem = typeof answer === "string" ? answer : findProblem(file, answer);
  return problem === undefined ? undefined : { address, problem };
}

async function compareNowhere(live: LiveApp): Promise<Difference | undefined> {
  const answer = await askLive(live, { address: NOWHERE, asBrowser: false });
  if (typeof answer === "string") return { address: NOWHERE, problem: answer };
  if (answer.status === 404) return undefined;
  return {
    address: NOWHERE,
    problem: `does not exist, but answered HTTP ${String(answer.status)}, not 404`,
  };
}

/** Says what is wrong with an answer, or `undefined` when a reader gets exactly the file we built. */
export function findProblem(file: BuiltFile, answer: LiveAnswer): string | undefined {
  const { status, headers, content } = answer;
  if (status !== 200) {
    return `answered HTTP ${String(status)} with ${String(content.byteLength)} bytes, not 200`;
  }
  if (Buffer.compare(content, file.content) !== 0) {
    return (
      `answered ${String(content.byteLength)} bytes that are not the ${String(file.content.byteLength)} we built: another ` +
      "version is live, or something on the way changed the file"
    );
  }
  const type = headers.get("Content-Type") ?? "nothing";
  if (!isSameType(type, file.contentType)) return `came as ${type}, not as ${file.contentType}`;
  return findWrongHeader(headersOf(file.address), headers);
}

/** Says which header is missing, has another value, or stayed although it is no longer expected. */
export function findWrongHeader(expected: HeaderValues, arrived: Headers): string | undefined {
  const wrong = Object.entries(expected).find(([name, value]) => arrived.get(name) !== value);
  if (wrong !== undefined) {
    const [name, value] = wrong;
    return `came with ${name}: ${arrived.get(name) ?? "nothing"}, not ${value}`;
  }
  const left = arrived.get(NOT_LEFT_BEHIND);
  if (left === null || NOT_LEFT_BEHIND in expected) return undefined;
  return `came with ${NOT_LEFT_BEHIND}: ${left}, which this build does not send`;
}

/**
 * Ends the live check.
 *
 * @param nextStep - What to do about a difference, where the caller does not say it.
 * @throws {@link ExpectedFailure} that names the first address that is not as built, and how many there are.
 */
export function refuseDifferences(differences: readonly Difference[], nextStep?: string): void {
  const [first] = differences;
  if (first === undefined) return;
  const others = differences.length - 1;
  const count = others === 0 ? "" : ` (and ${String(others)} more)`;
  throw new ExpectedFailure(
    [`The live app is not this build: ${first.address} ${first.problem}${count}.`, nextStep]
      .filter((line) => line !== undefined)
      .join("\n"),
  );
}

/** Returns the sentence for a live check that found nothing. */
export function describeSuccess({ appAddress }: LiveApp, files: readonly BuiltFile[]): string {
  return `${appAddress} shows this build: ${String(files.length)} files compared`;
}
