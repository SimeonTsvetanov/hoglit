// The proof that a reader gets what we built. "Published" is only Cloudflare's word for it: a file can answer with an error
// after a success, and something on the way can write into the page. So every file is fetched and compared.
import { type HeaderRule, type HeaderValues, headersOf } from "@app/app/server-headers";
import { ExpectedFailure } from "../shared/expected-failure.ts";
import { askLive, type LiveAnswer, type LiveTarget, type Question } from "./ask-live.ts";
import type { BuiltFile } from "./built-files.ts";
import { isPage, isSameType } from "./content-types.ts";
import { findInsecureProblem, findReportingHeader, insecureAddressOf } from "./zone-settings.ts";

/** An address that is not as it should be. */
export interface Difference {
  readonly address: string;
  /** What it did: "answered HTTP 500 with 0 bytes, not 200". */
  readonly problem: string;
  /** Whether a setting at Cloudflare is the cause, which no publication repairs. */
  readonly isSetting?: boolean | undefined;
}

/** One question, and how to judge what comes back. */
interface Inquiry extends Question {
  /** Says what is wrong with the answer, beyond what is asked of every answer. */
  readonly findOwnProblem: (answer: LiveAnswer) => string | undefined;
  /** Whether that problem lies in a setting at Cloudflare. */
  readonly isSetting?: boolean;
}

/** An address that no build has. */
const NOWHERE = "/there-is-no-such-file";

/**
 * A header that has to be gone once the build no longer sends it. After the launch a `noindex` that stayed would keep the
 * app out of every search, and all the bytes would be right.
 */
const NOT_LEFT_BEHIND = "X-Robots-Tag";

/**
 * Asks the live address for every file, for one that does not exist, and for the app without `https`.
 *
 * A page is asked for twice: as the browser that opens it, and plainly as our service worker, which keeps it only when its
 * hash is right.
 *
 * @returns Everything that is not as it should be, in the order of the files, but what a setting at Cloudflare causes comes
 * first: only the first is told, and whoever publishes again without correcting the setting fails again.
 */
export async function findDifferences(
  live: LiveTarget,
  files: readonly BuiltFile[],
): Promise<readonly Difference[]> {
  const inquire = (file: BuiltFile, asBrowser: boolean): Inquiry => ({
    address: file.address,
    asBrowser,
    findOwnProblem: (answer) => findProblem(file, answer, live.target.rules),
  });
  const inquiries: readonly Inquiry[] = [
    ...files.filter(({ contentType }) => isPage(contentType)).map((page) => inquire(page, true)),
    ...files.map((file) => inquire(file, false)),
    { address: NOWHERE, asBrowser: false, findOwnProblem: findNowhereProblem },
    {
      address: insecureAddressOf(live.target.address),
      asBrowser: false,
      findOwnProblem: (answer) => findInsecureProblem(answer, live.target.address),
      isSetting: true,
    },
  ];
  const judged = await Promise.all(inquiries.map((inquiry) => judge(live, inquiry)));
  const found = judged.filter((difference) => difference !== undefined);
  return [
    ...found.filter(({ isSetting }) => isSetting),
    ...found.filter(({ isSetting }) => !isSetting),
  ];
}

/**
 * Asks one question and says what is wrong with the answer.
 *
 * Each answer is searched for a header that makes the browser report, not only that of the page: they are all here anyway,
 * and a single file that carries one is enough for the browser to report about the whole address. It comes before
 * `findOwnProblem`, because it matters more to a reader than which version is live.
 */
async function judge(live: LiveTarget, inquiry: Inquiry): Promise<Difference | undefined> {
  const { address, findOwnProblem, isSetting } = inquiry;
  const answer = await askLive(live, inquiry);
  if (typeof answer === "string") return { address, problem: answer };
  const reporting = findReportingHeader(answer.headers);
  if (reporting !== undefined) return { address, problem: reporting, isSetting: true };
  const problem = findOwnProblem(answer);
  return problem === undefined ? undefined : { address, problem, isSetting };
}

function findNowhereProblem({ status }: LiveAnswer): string | undefined {
  if (status === 404) return undefined;
  return `does not exist, but answered HTTP ${String(status)}, not 404`;
}

/** Says what is wrong with an answer, or `undefined` when a reader gets exactly the file we built. */
export function findProblem(
  file: BuiltFile,
  answer: LiveAnswer,
  rules?: readonly HeaderRule[],
): string | undefined {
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
  return findWrongHeader(headersOf(file.address, rules), headers);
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
 * @param nextStep - What to do about a difference, where the caller does not say it. It is left out when a setting is wrong:
 * that problem names its own next step.
 * @throws {@link ExpectedFailure} that names the first address that is not as it should be, and how many answers are wrong
 * beside it.
 */
export function refuseDifferences(differences: readonly Difference[], nextStep?: string): void {
  const [first, ...others] = differences;
  if (first === undefined) return;
  const lines = [
    `What is live is not as it should be: ${first.address} ${first.problem}.`,
    others.length > 0 ? `Other answers that are wrong too: ${String(others.length)}.` : undefined,
    first.isSetting ? undefined : nextStep,
  ];
  throw new ExpectedFailure(lines.filter((line) => line !== undefined).join("\n"));
}

/** Returns the sentence for a live check that found nothing. */
export function describeSuccess({ target }: LiveTarget, files: readonly BuiltFile[]): string {
  return `${target.address} shows this build: ${String(files.length)} files compared`;
}
