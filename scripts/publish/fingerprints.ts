// What the live address answered before a publication, in short. After a put back it shows whether readers have again what
// they had. The old files themselves are gone from here: only the new build lies in the repository.
import { createHash } from "node:crypto";
import type { HeaderRule } from "@app/app/server-headers";
import { askLive, type LiveTarget, type Question } from "./ask-live.ts";
import type { BuiltFile } from "./built-files.ts";
import { isPage } from "./content-types.ts";
import type { Difference } from "./live-check.ts";

/** A question, and its answer in short. */
export interface Fingerprint extends Question {
  /** `undefined` when nothing came back, or only a fault of the server. */
  readonly answer: string | undefined;
}

/** The headers that belong to the answer. Others, such as the date, are new each time. */
const namesOfHeaders = (rules: readonly HeaderRule[]): readonly string[] => [
  "Content-Type",
  ...new Set(rules.flatMap(({ headers }) => Object.keys(headers))),
];

/** The files of a version that name all its others: the page those it opens with, the service worker those it keeps. */
const LISTS_OF_FILES = ["/", "/service-worker.js"];

/**
 * Remembers what readers get now: at every address of the new build, and at those that only the live version has. A page is
 * asked for as a browser asks, too.
 */
export async function takeFingerprints(
  live: LiveTarget,
  files: readonly BuiltFile[],
): Promise<readonly Fingerprint[]> {
  const pages = files.filter(({ contentType }) => isPage(contentType));
  const addresses = new Set([
    ...files.map(({ address }) => address),
    ...(await findNamedFiles(live)),
  ]);
  return Promise.all([
    ...pages.map(({ address }) => takeFingerprint(live, { address, asBrowser: true })),
    ...[...addresses].map((address) => takeFingerprint(live, { address, asBrowser: false })),
  ]);
}

/** Returns every address that answers otherwise than it did when the fingerprints were taken. */
export async function findChanges(
  live: LiveTarget,
  before: readonly Fingerprint[],
): Promise<readonly Difference[]> {
  // Silence or a fault of the server may have passed a moment later. Nothing is known about such an address, so it cannot
  // have changed.
  const known = before.filter(({ answer }) => answer !== undefined);
  const found = await Promise.all(
    known.map(async ({ address, asBrowser, answer }) => {
      const now = await takeFingerprint(live, { address, asBrowser });
      if (now.answer === answer) return undefined;
      const whom = asBrowser ? " a browser" : "";
      return { address, problem: `answers${whom} otherwise than before the publication` };
    }),
  );
  return found.filter((change) => change !== undefined);
}

/** Finds the scripts and styles of the live version. Their names carry a hash, so the new build may not have them. */
export async function findNamedFiles(live: LiveTarget): Promise<readonly string[]> {
  const answers = await Promise.all(
    LISTS_OF_FILES.map((address) => askLive(live, { address, asBrowser: false })),
  );
  return answers
    .filter((answer) => typeof answer !== "string")
    .flatMap(
      ({ content }) =>
        Buffer.from(content)
          .toString()
          .match(/\/assets\/[\w.-]+/g) ?? [],
    );
}

async function takeFingerprint(live: LiveTarget, question: Question): Promise<Fingerprint> {
  const answer = await askLive(live, question);
  if (typeof answer === "string" || answer.status >= 500) return { ...question, answer: undefined };
  const headers = namesOfHeaders(live.target.rules).map((name) => answer.headers.get(name));
  const hash = createHash("sha256").update(answer.content).digest("hex");
  return { ...question, answer: JSON.stringify([answer.status, hash, headers]) };
}
