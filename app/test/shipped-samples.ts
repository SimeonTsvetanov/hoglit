// The test books are for tests. This looks for them in the built app, where nobody would notice them but the reader who has
// to download them.
import { existsSync, globSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { normalizePath } from "vite";
import { listBuiltFiles } from "./build-off.ts";

const SHELF = "samples";

/** What {@link findShippedSamples} looks for, and where. */
interface ShippedSamplesCheck {
  /** The root of the repository, as a full path. */
  readonly root: string;
  /** The books that are packed only when a test asks, by name: no file on the shelf has their bytes. */
  readonly books: ReadonlyMap<string, Uint8Array>;
}

/**
 * Builds the app in memory and returns a sentence for each file in it that comes from the sample shelf, or that is a copy of
 * a sample under another name.
 */
export async function findShippedSamples({
  root,
  books,
}: ShippedSamplesCheck): Promise<readonly string[]> {
  const readBytes = (file: string): string => readFileSync(join(root, file), "hex");
  const samples = new Map([
    ...listFiles(root, `${SHELF}/shelf`).map((file) => [readBytes(file), file] as const),
    ...[...books].map(([name, bytes]) => [Buffer.from(bytes).toString("hex"), name] as const),
  ]);
  // Vite copies app/public as it is and names none of its files.
  // A page that the build writes itself, as the one about privacy, has a path and no file: nothing there to compare.
  const shipped = [...(await listBuiltFiles(root)), ...listFiles(root, "app/public")].filter(
    (file) => existsSync(join(root, file)),
  );
  return shipped.flatMap((file) => {
    const sample = file.startsWith(`${SHELF}/`) ? file : samples.get(readBytes(file));
    return sample === undefined ? [] : [describeProblem(file, sample)];
  });
}

function describeProblem(file: string, sample: string): string {
  const what = file === sample ? file : `${file}, a copy of ${sample},`;
  return `${what} is in the built app, and samples are only for tests. Remove what brings it there.`;
}

function listFiles(root: string, folder: string): readonly string[] {
  return globSync(`${folder}/**/*`, { cwd: root, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => normalizePath(relative(root, join(entry.parentPath, entry.name))));
}
