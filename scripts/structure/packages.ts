// Reads the package.json files: which folders are packages, through which doors they are entered, and which
// outside packages the repository has declared.
import { posix } from "node:path";
import { ExpectedFailure } from "../shared/expected-failure.ts";
import { isObject, parseObject } from "../shared/json.ts";
import { isInside } from "./paths.ts";

/** One package of our own workspace. */
export interface WorkspacePackage {
  /** `@app/core` */
  readonly name: string;
  /** `packages/core` */
  readonly folder: string;
  /** Its doors: the name an import uses, `@app/core/contracts`, and the file behind it, seen from the root. */
  readonly doors: ReadonlyMap<string, string>;
}

/** What all the package.json files say together. */
export interface Workspace {
  /** Our own packages, without the root, which nothing can import. */
  readonly packages: readonly WorkspacePackage[];
  /** The outside packages that any package.json asks for. */
  readonly outsidePackages: ReadonlySet<string>;
}

const DEPENDENCY_KEYS = [
  "dependencies",
  "devDependencies",
  "peerDependencies",
  "optionalDependencies",
];
/** Every version that pnpm reads as a folder: it leads to our own code, whatever name it is given. */
const OWN_VERSION = /^((workspace|link|file):|[./])/;

/**
 * Returns the packages of the repository.
 *
 * @param manifests - The text of every package.json, by its path from the root.
 * @throws {@link ExpectedFailure} when a package.json has no name, or opens a door that is not one named file.
 */
export function readWorkspace(manifests: ReadonlyMap<string, string>): Workspace {
  const packages: WorkspacePackage[] = [];
  const outsidePackages = new Set<string>();
  for (const [path, text] of manifests) {
    const manifest = parseObject(text, {
      name: path,
      nextStep: "repair the text; the last working version is in git",
    });
    for (const name of listOutsidePackages(manifest)) outsidePackages.add(name);
    const folder = posix.dirname(path);
    if (folder !== ".") packages.push(readPackage(manifest, folder));
  }
  return { packages, outsidePackages };
}

/** Returns the package a file belongs to, or `undefined` for a file of the root. */
export function packageOf(
  path: string,
  packages: readonly WorkspacePackage[],
): WorkspacePackage | undefined {
  return packages.find(({ folder }) => isInside(path, folder));
}

/**
 * Returns the files behind the doors of packages, seen from the root.
 *
 * @param isMeant - Chooses the doors by their names without the package: `storage/memory`, or `""` for the door ".".
 */
export function filesBehindDoors(
  packages: readonly WorkspacePackage[],
  isMeant: (door: string) => boolean,
): ReadonlySet<string> {
  return new Set(
    packages.flatMap(({ name, doors }) =>
      [...doors].flatMap(([door, file]) => (isMeant(door.slice(name.length + 1)) ? [file] : [])),
    ),
  );
}

function readPackage(
  manifest: Readonly<Record<string, unknown>>,
  folder: string,
): WorkspacePackage {
  const { name, exports = {} } = manifest;
  if (typeof name !== "string") {
    throw new ExpectedFailure(
      `${folder}/package.json has no "name": give it one, like "@app/core"`,
    );
  }
  if (!isObject(exports)) throw new ExpectedFailure(describeDoors(folder, "is not an object"));
  const doors = Object.entries(exports).map(([door, file]) => {
    // A pattern would open every file behind it, and a condition would hide which file is meant.
    if (!/^\.(\/[^*]+)?$/.test(door) || typeof file !== "string" || !/^\.\/[^*]+$/.test(file)) {
      throw new ExpectedFailure(
        describeDoors(folder, `has the door "${door}": ${JSON.stringify(file)}`),
      );
    }
    return [posix.join(name, door), posix.join(folder, file)] as const;
  });
  return { name, folder, doors: new Map(doors) };
}

function describeDoors(folder: string, problem: string): string {
  return (
    `"exports" in ${folder}/package.json ${problem}. ` +
    'Name every door by itself, like "./contracts": "./src/contracts/index.ts"'
  );
}

function listOutsidePackages(manifest: Readonly<Record<string, unknown>>): readonly string[] {
  return DEPENDENCY_KEYS.flatMap((key) => Object.entries(manifest[key] ?? {}))
    .filter(([, version]) => !OWN_VERSION.test(String(version)))
    .map(([name]) => name);
}
