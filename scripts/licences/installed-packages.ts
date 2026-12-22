// Turns the output of `pnpm licenses list --json` into the packages the licence check works with.
// Text in, values out: main.ts does the reading, so the tests need no installed packages.
import { ExpectedFailure } from "./expected-failure.ts";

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

/** A text we read, as a failure message has to describe it. */
interface Source {
  readonly name: string;
  readonly nextStep: string;
}

const PNPM_LIST: Source = {
  name: "the list from pnpm",
  nextStep: "run `pnpm -r licenses list --json` to see what it prints",
};

/**
 * Returns one entry per installed folder; none for an empty list, which is normal for the packages that ship.
 *
 * @param output - What `pnpm licenses list --json` printed: licence → packages, each with its `paths`.
 * @throws {@link ExpectedFailure} when pnpm reports an error or the text is not such a list. An entry without
 * content is refused too: skipped, its package would never be checked.
 */
export function parseListing(output: string): readonly ListedPackage[] {
  const listing = parseObject(output, PNPM_LIST);
  refusePnpmError(listing);
  return Object.entries(listing).flatMap(([licence, entries]) =>
    readFolders(licence, entries).map((folder) => ({ licence, folder })),
  );
}

/**
 * Joins an entry of the list with what the package says about itself.
 *
 * @param listed - The entry of pnpm's list.
 * @param manifest - The text of the `package.json` in its folder.
 * @throws {@link ExpectedFailure} when the manifest is not JSON or has no name or version.
 */
export function describePackage(listed: ListedPackage, manifest: string): InstalledPackage {
  const source: Source = {
    name: `package.json in ${listed.folder}`,
    nextStep: "run `pnpm install --force` to install it again",
  };
  const { name, version, os, cpu } = parseObject(manifest, source);
  if (typeof name !== "string" || typeof version !== "string") {
    throw unusable(source, "has no name or no version");
  }
  return {
    name,
    version,
    licence: listed.licence,
    platformBound: isFilledListOfTexts(os) || isFilledListOfTexts(cpu),
  };
}

function parseObject(text: string, source: Source): Record<string, unknown> {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (cause) {
    throw unusable(source, "is not JSON", { cause });
  }
  if (!isObject(value)) throw unusable(source, "is not a JSON object");
  return value;
}

/** pnpm prints its error in place of the list, and the pipe to this check loses its exit code. */
function refusePnpmError({ error }: Record<string, unknown>): void {
  if (isObject(error) && typeof error["message"] === "string") {
    throw new ExpectedFailure(
      `pnpm failed: ${error["message"]}\nRepair that, then run the command again.`,
    );
  }
}

function readFolders(licence: string, entries: unknown): readonly string[] {
  if (!Array.isArray(entries) || entries.length === 0) {
    throw unusable(PNPM_LIST, `names no packages for the licence ${licence}`);
  }
  return entries.flatMap((entry: unknown) => {
    const folders = isObject(entry) ? entry["paths"] : undefined;
    if (!isFilledListOfTexts(folders)) {
      throw unusable(PNPM_LIST, `has a package without paths for the licence ${licence}`);
    }
    return folders;
  });
}

function unusable(source: Source, problem: string, options?: ErrorOptions): ExpectedFailure {
  return new ExpectedFailure(`${source.name} ${problem}: ${source.nextStep}`, options);
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFilledListOfTexts(value: unknown): value is readonly string[] {
  return (
    Array.isArray(value) && value.length > 0 && value.every((item) => typeof item === "string")
  );
}
