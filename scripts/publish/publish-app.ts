// One publication from the first request to the proof: upload, publish, prove, and put the old version back when the proof
// fails. Cloudflare shows a new version at once, so for about a minute readers can have one that nobody has proved yet.
import { ExpectedFailure } from "../shared/expected-failure.ts";
import type { BuiltFile } from "./built-files.ts";
import { attachDomain, openUploadSession, publishVersion, uploadGroup } from "./cloudflare.ts";
import { takeEarlierFiles } from "./earlier-files.ts";
import { describeSuccess, findDifferences, refuseDifferences } from "./live-check.ts";
import { lookAgain } from "./look-again.ts";
import {
  type Before,
  putBack,
  rememberLiveVersion,
  settleUnclear,
  type WayBack,
} from "./put-back.ts";
import { makeUploadManifest } from "./upload-manifest.ts";

/** What a publication works with. */
export interface Publication extends WayBack {
  readonly files: readonly BuiltFile[];
  /** The day in the form `2026-12-31`. */
  readonly today: string;
  /** Takes one line about each step that is done. */
  readonly say: (line: string) => void;
}

/**
 * Publishes the files and proves that they are live.
 *
 * @throws {@link ExpectedFailure} when a step fails. It says what went wrong and what readers have now.
 */
export async function publishApp(publication: Publication): Promise<void> {
  const { files, live, ask, say } = publication;
  const { before, completionToken } = await prepare(publication);
  let isPublished = false;
  try {
    await publishVersion(ask, completionToken, live.target);
    isPublished = true;
    say("published; now every file is fetched and compared");
    await prove(publication);
  } catch (error) {
    // Also after a mistake of our own: the new version may be live, and nobody has proved it.
    const outcome = isPublished
      ? await putBack(publication, before)
      : await settleUnclear(publication, before, error);
    if (error instanceof ExpectedFailure) throw addOutcome(error, outcome);
    say(outcome);
    throw error;
  }
  say(describeSuccess(live, files));
}

/** Does everything that a reader cannot notice: remembers what is live, and uploads. */
async function prepare(
  publication: Publication,
): Promise<{ before: Before; completionToken: string }> {
  try {
    const { live, files, today, say } = publication;
    const before = await rememberLiveVersion(publication, files);
    // Not proved later: they are no part of the new version, and without one of them it is as good.
    const earlier = await takeEarlierFiles(live, files, today);
    say(
      `${String(Math.max(earlier.length - 1, 0))} files of the versions before stay for the apps that are open`,
    );
    return { before, completionToken: await upload(publication, [...files, ...earlier]) };
  } catch (error) {
    if (!(error instanceof ExpectedFailure)) throw error;
    throw addOutcome(error, "Nothing was published: readers have what they had before.");
  }
}

/** Uploads the files that Cloudflare does not have yet, and returns the token for one version made of all of them. */
async function upload(
  { ask, live, say }: Publication,
  files: readonly BuiltFile[],
): Promise<string> {
  const { jwt, buckets } = await openUploadSession(
    ask,
    makeUploadManifest(files),
    live.target.worker,
  );
  let completionToken = buckets.length === 0 ? jwt : undefined;
  for (const hashes of buckets) {
    completionToken = await uploadGroup(ask, jwt, pickFiles(files, hashes));
  }
  if (completionToken === undefined) {
    throw new ExpectedFailure(
      "Cloudflare took every file and gave no token to publish them. Publish again: it opens a new upload.",
    );
  }
  say(`uploaded ${String(buckets.flat().length)} new files of ${String(files.length)}`);
  return completionToken;
}

/** Returns one file for each hash. Two files with the same content and type share one, and are uploaded once. */
function pickFiles(files: readonly BuiltFile[], hashes: readonly string[]): readonly BuiltFile[] {
  return hashes.map((wanted) => {
    const file = files.find(({ hash }) => hash === wanted);
    if (file !== undefined) return file;
    throw new ExpectedFailure(
      `Cloudflare asks for a file with the hash ${wanted}, which this build does not have. Publish again.`,
    );
  });
}

/** Makes sure that the address leads to the new version, and that every file there is the one we built. */
async function prove({ ask, live, files, clock }: Publication): Promise<void> {
  await attachDomain(ask, new URL(live.target.address).hostname, live.target.worker);
  refuseDifferences(await lookAgain(() => findDifferences(live, files), clock));
}

function addOutcome(error: ExpectedFailure, outcome: string): ExpectedFailure {
  return new ExpectedFailure(`${error.message}\n${outcome}`, { cause: error });
}
