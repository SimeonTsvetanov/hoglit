// The parts of the app that a device keeps only from their first use on, because they are large or few readers need them.
// `keepLater` in app/vite.config.ts names one; app/build/offline.ts writes them into the service worker, which keeps them.
import type { Plugin, Rolldown } from "vite";
import { addressOf } from "./addresses.ts";
import type { BuiltFile } from "./weigh-files.ts";

/** Files that belong together: the device keeps all of them or none. */
export interface LaterPart {
  /**
   * What the part is, in small letters, digits and hyphens; no other part has the same. The worker tells by it that the part
   * of a new version is the one that the reader has used in the old one. So it stays the same from release to release.
   */
  readonly name: string;
  /** Fits the address of each file of the part, such as `/assets/lora-latin-wght-normal-BLnX8fkT.woff2`. */
  readonly files: RegExp;
  /**
   * Whether everybody needs it, only not for the first screen. The device then keeps it as soon as the app stands, without
   * waiting for a first use: the first visit stays light, and a minute later the part opens without a connection too.
   */
  readonly isForEverybody?: boolean;
}

/** A part with the files that the build has made for it. */
export interface FilledPart {
  readonly name: string;
  readonly isForEverybody: boolean;
  readonly files: readonly BuiltFile[];
}

/** Under this name a plugin tells others about its part. */
interface LaterPartApi {
  readonly laterPart: LaterPart;
}

/**
 * Leaves a part out of the first visit: it is kept for use without a connection when it is first used. This plugin only
 * names the part; `addServiceWorker` finds it among the plugins.
 *
 * The first file that is asked for brings all others of the part with it, and the reader waits for them. So a part is what
 * somebody uses at one time: one font, not all fonts.
 *
 * It has not always arrived when a reader has no connection. Whoever adds a part sees to it that nothing stays empty then:
 * a page of its own gives way to the note of app/build/not-kept-note.ts, a text shows in the next font of its list, and a
 * screen says `PART_NOT_SHOWN`.
 *
 * What an earlier release kept at the first visit and this one names here is gone from a device after the update, until it
 * is used again.
 *
 * @example
 * keepLater({ name: "font-lora", files: /^\/assets\/lora-/ });
 */
export function keepLater(laterPart: LaterPart): Plugin<LaterPartApi> {
  return { name: `keep-later-${laterPart.name}`, api: { laterPart } };
}

/** Lists the parts that the plugins of a build name with {@link keepLater}. */
export function listLaterParts(plugins: readonly Plugin<unknown>[]): readonly LaterPart[] {
  return plugins.flatMap(({ api }) => (isLaterPartApi(api) ? [api.laterPart] : []));
}

function isLaterPartApi(api: unknown): api is LaterPartApi {
  return typeof api === "object" && api !== null && "laterPart" in api;
}

/** Says whether a file belongs to a part. `test` would not do: with the flag `g` it begins where its last match has ended. */
const fits = (address: string, { files }: LaterPart): boolean => address.search(files) !== -1;

/**
 * Divides files into those of the first visit and those of each later part. A part without a file among them is left out:
 * that of a module that sleeps.
 */
export function divideFiles(
  files: readonly BuiltFile[],
  parts: readonly LaterPart[],
): { readonly first: readonly BuiltFile[]; readonly later: readonly FilledPart[] } {
  return {
    first: files.filter(({ address }) => !parts.some((part) => fits(address, part))),
    later: parts
      .map((part) => ({
        name: part.name,
        isForEverybody: part.isForEverybody ?? false,
        files: files.filter(({ address }) => fits(address, part)),
      }))
      .filter((part) => part.files.length > 0),
  };
}

/**
 * Says what is wrong with the parts of a build, and what to do about it.
 *
 * @param bundle - What Vite has built.
 * @param files - Every file that is published, also what only a sleeping module loads.
 * @param parts - The parts, as `keepLater` names them.
 */
export function findPartProblem(
  bundle: Rolldown.OutputBundle,
  files: readonly BuiltFile[],
  parts: readonly LaterPart[],
): string | undefined {
  return (
    findWrongName(parts) ??
    parts.map((part) => findEmptyPart(part, files)).find((problem) => problem !== undefined) ??
    files.map((file) => findSharedFile(file, parts)).find((problem) => problem !== undefined) ??
    findCutImport(bundle, parts)
  );
}

/** The worker tells the parts apart by their names, and finds the end of a name in a longer one by the colon after it. */
function findWrongName(parts: readonly LaterPart[]): string | undefined {
  const names = parts.map(({ name }) => name);
  const twice = names.find((name, place) => names.indexOf(name) !== place);
  if (twice !== undefined) {
    return `Two later parts are named "${twice}". Give each \`keepLater\` a name of its own.`;
  }
  const wrong = names.find((name) => !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name));
  if (wrong === undefined) return undefined;
  return (
    `"${wrong}" cannot be the name of a later part. ` +
    'Give `keepLater` one of small letters, digits and hyphens, such as "font-lora".'
  );
}

function findEmptyPart(part: LaterPart, files: readonly BuiltFile[]): string | undefined {
  if (files.some(({ address }) => fits(address, part))) return undefined;
  return (
    `The part "${part.name}" is to be kept when it is first used, but no built file fits ${String(part.files)}. ` +
    "Correct the pattern, or take the part out where `keepLater` names it."
  );
}

function findSharedFile({ address }: BuiltFile, parts: readonly LaterPart[]): string | undefined {
  const owners = parts.filter((part) => fits(address, part)).map(({ name }) => `"${name}"`);
  if (owners.length < 2) return undefined;
  return (
    `${address} belongs to more than one part that is kept when it is first used: ${owners.join(" and ")}. ` +
    "Give `keepLater` patterns that fit no file twice."
  );
}

/**
 * Finds a script or a page that needs something of a later part at once: a script what it does not import with
 * `import("…")`, a page its scripts and styles. Only a later part may need what comes for everybody. Without a connection the browser would refuse such a script, and with it
 * perhaps the whole app, and show such a page without its look.
 */
function findCutImport(
  bundle: Rolldown.OutputBundle,
  parts: readonly LaterPart[],
): string | undefined {
  const partOf = (address: string): LaterPart | undefined =>
    parts.find((part) => fits(address, part));
  for (const file of Object.values(bundle)) {
    for (const address of listNeeded(file)) {
      const part = partOf(address);
      const own = partOf(addressOf(file.fileName));
      if (part === undefined || part === own) continue;
      // Whoever uses a part gets both files at that moment, and the worker keeps both.
      if (own !== undefined && part.isForEverybody === true) continue;
      return (
        `${file.fileName} cannot do without ${address}, which is kept only with the part "${part.name}". ` +
        'Import that part with `import("…")` where it is used, or keep the file at the first visit.'
      );
    }
  }
  return undefined;
}

/** Lists the addresses that a script or a page asks for as soon as it is loaded. */
function listNeeded(file: Rolldown.OutputAsset | Rolldown.OutputChunk): readonly string[] {
  if (file.type === "chunk") {
    return [...file.imports, ...(file.viteMetadata?.importedCss ?? [])].map(addressOf);
  }
  if (!file.fileName.endsWith(".html")) return [];
  // Only what Vite has built: a link to another page is a choice of the reader.
  const links = String(file.source).matchAll(/(?:href|src)="(\/assets\/[^"]*)"/g);
  return [...links].map(([, address = ""]) => address);
}
