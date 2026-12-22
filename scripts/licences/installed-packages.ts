// Turns the output of `pnpm licenses list --json` into the packages the licence check works with.
// Text in, values out: main.ts does the reading, so the tests need no installed packages.

/** One entry of pnpm's list: a licence and the folder of a package that has it. */
export interface ListedPackage {
  readonly licence: string;
  readonly folder: string;
}

/** An installed package with the licence pnpm found for it. */
export interface InstalledPackage {
  readonly name: string;
  readonly version: string;
  readonly licence: string;
  /** Whether it is made for one operating system or processor, so that other computers install another one. */
  readonly platformBound: boolean;
}

/**
 * Returns one entry per installed folder.
 *
 * @param output - What `pnpm licenses list --json` printed: licence → packages, each with its `paths`.
 * @throws {@link Error} when the text is not such a list or names no package. An empty list would pass every
 * check, so it is refused instead of being believed.
 */
export function parseListing(output: string): readonly ListedPackage[] {
  const listing = parseObject(output, "the list from pnpm");
  const packages = Object.entries(listing).flatMap(([licence, entries]) =>
    readFolders(entries).map((folder) => ({ licence, folder })),
  );
  if (packages.length === 0) {
    throw new Error("pnpm lists no packages: run `pnpm install` first");
  }
  return packages;
}

/**
 * Joins an entry of the list with what the package says about itself.
 *
 * @param listed - The entry of pnpm's list.
 * @param manifest - The text of the `package.json` in its folder.
 * @throws {@link Error} when the manifest is not JSON or has no name or version.
 */
export function describePackage(listed: ListedPackage, manifest: string): InstalledPackage {
  const { name, version, os, cpu } = parseObject(manifest, `package.json in ${listed.folder}`);
  if (typeof name !== "string" || typeof version !== "string") {
    throw new Error(`package.json in ${listed.folder} has no name or no version`);
  }
  return {
    name,
    version,
    licence: listed.licence,
    platformBound: os !== undefined || cpu !== undefined,
  };
}

function parseObject(text: string, source: string): Record<string, unknown> {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (cause) {
    throw new Error(`${source} is not JSON`, { cause });
  }
  if (!isObject(value)) throw new Error(`${source} is not a JSON object`);
  return value;
}

function readFolders(entries: unknown): readonly string[] {
  if (!Array.isArray(entries)) throw new Error("the list from pnpm has a licence without packages");
  return entries.flatMap((entry: unknown) => {
    const folders = isObject(entry) ? entry["paths"] : undefined;
    if (!isListOfTexts(folders)) throw new Error("the list from pnpm has a package without paths");
    return folders;
  });
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isListOfTexts(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}
