// The files of the versions before, which stay at the address for a while. An app that is open keeps its version until the
// reader takes the new one, and fetches a part when it is first used: the player, what opens a PDF. The name of such a file
// holds a hash of its content, so a release gives many of them another name. Until 2026-12-31 the old ones were gone at once,
// and whoever added a recording in an open app was told to look at the connection.
import { z } from "zod";
import { askLive, type LiveTarget } from "./ask-live.ts";
import { type BuiltFile, describeFile } from "./built-files.ts";
import { isPage, isSameType } from "./content-types.ts";
import { findNamedFiles } from "./fingerprints.ts";

/** Address → the day of the release that no longer had the file, `2026-12-31`. */
type EarlierFiles = Readonly<Record<string, string>>;

const LIST = "/earlier-files.json";
const EARLIER_FILES = z.record(z.string().regex(/^\/assets\/[\w.-]+$/), z.iso.date());

/** How long a file stays after the last release that had it. Ours: whoever comes back later has the new version by then. */
const KEPT_DAYS = 14;
/**
 * The most that stay, the newest first. A release leaves about 250 behind (0.82 → 0.83), so these are twelve releases.
 * Cloudflare takes 20,000 files in one version (https://developers.cloudflare.com/workers/platform/limits/, "Static Assets").
 */
const MOST_KEPT = 3000;
/** How many are asked for at once: all together, the last ones would come too late. */
const AT_ONCE = 100;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Fetches from the live address what the new build no longer has and an open app may still ask for, and writes the list for the
 * next release. A file that does not come is left out: it helps an old version, and may not hold back the new one.
 *
 * @param today - The day of this release, `2026-12-31`.
 */
export async function takeEarlierFiles(
  live: LiveTarget,
  files: readonly BuiltFile[],
  today: string,
): Promise<readonly BuiltFile[]> {
  const built = new Set(files.map(({ address }) => address));
  const left = (await findNamedFiles(live)).map((address) => [address, today] as const);
  const wanted = Object.entries({ ...(await readList(live)), ...Object.fromEntries(left) })
    .filter(([address, day]) => !built.has(address) && isKept(day, today))
    .toSorted(([, one], [, other]) => other.localeCompare(one))
    .slice(0, MOST_KEPT);
  const kept: BuiltFile[] = [];
  for (let start = 0; start < wanted.length; start += AT_ONCE) {
    const group = wanted.slice(start, start + AT_ONCE);
    const taken = await Promise.all(group.map(([address]) => takeFile(live, address)));
    kept.push(...taken.filter((file) => file !== undefined));
  }
  if (kept.length === 0) return [];
  const days = new Map(wanted);
  const list = Object.fromEntries(kept.map(({ address }) => [address, days.get(address) ?? today]));
  return [...kept, describeFile(LIST, Buffer.from(JSON.stringify(list)))];
}

const isKept = (day: string, today: string): boolean =>
  Date.parse(today) - Date.parse(day) <= KEPT_DAYS * DAY_MS;

/** Reads the list of the release before. Without one, or with one that is no list, only the live version counts. */
async function readList(live: LiveTarget): Promise<EarlierFiles> {
  const answer = await askLive(live, { address: LIST, asBrowser: false });
  if (typeof answer === "string" || answer.status !== 200) return {};
  try {
    return EARLIER_FILES.parse(JSON.parse(Buffer.from(answer.content).toString()));
  } catch {
    // because it only names what may stay a little longer, and the next release writes a whole one
    return {};
  }
}

/** Fetches one file. An error page of the server is none. */
async function takeFile(live: LiveTarget, address: string): Promise<BuiltFile | undefined> {
  const answer = await askLive(live, { address, asBrowser: false });
  if (typeof answer === "string" || answer.status !== 200) return undefined;
  const file = describeFile(address, answer.content);
  const isRight = isSameType(answer.headers.get("Content-Type") ?? "", file.contentType);
  return isRight && !isPage(file.contentType) ? file : undefined;
}
