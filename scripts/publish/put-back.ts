// The way back: what readers had before a publication, and how they get it again when the publication fails.
import { type AskCloudflare, Refusal } from "./ask-cloudflare.ts";
import type { LiveApp } from "./ask-live.ts";
import type { BuiltFile } from "./built-files.ts";
import { readLiveVersions, showVersions, type VersionShare } from "./cloudflare.ts";
import { findChanges, type Fingerprint, takeFingerprints } from "./fingerprints.ts";
import { type Clock, lookAgain } from "./look-again.ts";
import { WORKER_NAME } from "./target.ts";

/** Where to put a version back, and how to see that it is there. */
export interface WayBack {
  readonly ask: AskCloudflare;
  readonly live: LiveApp;
  readonly clock: Clock;
}

/** What readers had before, to be put back and to be compared with. */
export interface Before {
  /** `undefined` when nothing was ever published. */
  readonly versions: readonly VersionShare[] | undefined;
  readonly fingerprints: readonly Fingerprint[];
}

const BY_HAND = `Choose the version from before by hand: Cloudflare's dashboard, Workers & Pages, ${WORKER_NAME}, Deployments, Rollback.`;

/** Remembers what readers have now. */
export async function rememberLiveApp(
  { ask, live }: Pick<WayBack, "ask" | "live">,
  files: readonly BuiltFile[],
): Promise<Before> {
  return {
    versions: await readLiveVersions(ask),
    fingerprints: await takeFingerprints(live, files),
  };
}

/**
 * Settles a request to publish that ended with an error. Only a clear no means that nothing happened: behind a lost answer
 * or a fault on Cloudflare's side the new version may be live, or may still become so.
 *
 * @returns The sentence about what readers have now.
 */
export async function settleUnclear(way: WayBack, before: Before, error: unknown): Promise<string> {
  if (isClearNo(error)) {
    return "Cloudflare did not publish the new version: readers have what they had before.";
  }
  if (before.versions !== undefined && (await isLive(way.ask, before.versions))) {
    return (
      "Cloudflare still shows the version from before, but the request may yet take effect. Run `pnpm publish:check` in a " +
      "few minutes: it says whether this build is live."
    );
  }
  return putBack(way, before);
}

/**
 * Shows readers again what they had before, and looks whether they have it.
 *
 * @returns The sentence about how that went. It does not throw: the failure before it is the one to be told.
 */
export async function putBack(
  { ask, live, clock }: WayBack,
  { versions, fingerprints }: Before,
): Promise<string> {
  if (versions === undefined) {
    return (
      "There was no version before this one, so none can be put back: readers may have the new one, unproved. Repair what is " +
      "named above, then run `pnpm publish:app` again."
    );
  }
  try {
    await showVersions(ask, versions).catch(async (error: unknown) => {
      // An answer can be lost after the deed. Only Cloudflare can tell: the edge may show the old version merely because the
      // new one has not reached it yet. After a clear no it is not asked, because its list can lag behind.
      if (isClearNo(error) || !(await isLive(ask, versions))) throw error;
    });
    const [changed] = await lookAgain(() => findChanges(live, fingerprints), clock);
    if (changed === undefined) {
      return (
        "The version from before is back: every address that answered before the publication answers the same again. Repair " +
        "what is named above, then publish again."
      );
    }
    return `The version from before was put back, but ${changed.address} ${changed.problem}. ${BY_HAND}`;
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return `The version from before may NOT be back, and readers may have a broken app. ${BY_HAND} What went wrong: ${reason}`;
  }
}

/** Says whether Cloudflare refused, so that nothing happened. After a fault on its side (HTTP 5xx) nobody knows. */
function isClearNo(error: unknown): boolean {
  return error instanceof Refusal && error.status < 500;
}

/** Says whether Cloudflare names these versions as the live ones. When it does not answer, nothing is sure: `false`. */
async function isLive(ask: AskCloudflare, versions: readonly VersionShare[]): Promise<boolean> {
  const now = await readLiveVersions(ask).catch(() => undefined);
  return JSON.stringify(now) === JSON.stringify(versions);
}
