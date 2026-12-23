// The build switch, checked where it counts: in the built files. A module outside core that MODULES does not list may
// still be in the repository, and then nothing of it may reach the reader (docs/PLAN.md §8).
import { globSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import type { ModuleId } from "@app/core/contracts";
import { build, normalizePath } from "vite";
import { vi } from "vitest";
import { isObject } from "../../scripts/shared/json.ts";
import { collectSourceFiles } from "../build/source-files.ts";

/** What {@link findBuildOffProblems} compares. */
interface BuildOffCheck {
  /** The root of the repository, as a full path. */
  readonly root: string;
  /** The module list of the app in it. */
  readonly modules: readonly { readonly id: ModuleId }[];
}

/**
 * Builds the app in memory and returns a sentence for each source file in the built files that belongs to a build-off
 * module: code, workers, style files, pictures and any other file that is copied.
 *
 * @remarks
 * The folder is the marker of a module: a text in its manifest could be dropped from the build while the code beside it
 * stays. Not seen: a module without a `module.ts`, and what the build writes in place without naming its file, which is a
 * small constant, a picture that a style file asks for with `?inline`, and a class taken over with `composes … from`.
 */
export async function findBuildOffProblems({
  root,
  modules,
}: BuildOffCheck): Promise<readonly string[]> {
  const listed = new Set<string>(modules.map(({ id }) => id));
  const folders = await findModuleFolders(root);
  const files = await listBuiltFiles(root);
  return [...folders]
    .filter(([, id]) => !listed.has(id))
    .flatMap(([folder, id]) =>
      files
        .filter((file) => file.startsWith(`${folder}/`))
        .map((file) => describeProblem(file, id)),
    );
}

/** Says what is wrong and how to repair it. A module of the server cannot be listed: the server is another program. */
function describeProblem(file: string, id: string): string {
  return id.startsWith("edge.")
    ? `${file} is in the built files, but ${id} belongs to the server. Remove what brings this file into the app.`
    : `${file} is in the built files, but ${id} is not in the module list. ` +
        `Add the manifest of ${id} to MODULES in app/src/modules.ts, or remove what brings this file into the app.`;
}

/** Returns the folder of every module outside core, each with the id of the module. Core rules have no build switch. */
async function findModuleFolders(root: string): Promise<ReadonlyMap<string, string>> {
  const paths = globSync("{app,edge,packages/*}/src/**/module.ts", { cwd: root })
    .map((path) => normalizePath(path))
    .filter((path) => !path.startsWith("packages/core/"));
  return new Map(
    await Promise.all(
      paths.map(async (path) => [dirname(path), await readModuleId(root, path)] as const),
    ),
  );
}

/** Loads the manifest instead of guessing the id from the folder: a book format lies one folder deeper than others. */
async function readModuleId(root: string, path: string): Promise<string> {
  const file: unknown = await import(join(root, path));
  const [id, ...others] = Object.values(isObject(file) ? file : {})
    .filter(isObject)
    .map((exported) => exported["id"])
    .filter((value) => typeof value === "string");
  // A port has an id too. Taken for the manifest, it could pass the module off as another one that is listed.
  if (id === undefined || others.length > 0) {
    throw new Error(
      `${path} has to export one manifest and nothing else that has an id. ` +
        "Write the manifest there with defineModule, and move the rest to a file of its own.",
    );
  }
  return id;
}

/** Builds the app as `pnpm build` does, without writing it, and returns the source files in it, seen from the root. */
export async function listBuiltFiles(root: string): Promise<readonly string[]> {
  // Vitest sets it to "test", and Vite would then build in the code that only a developer sees.
  vi.stubEnv("NODE_ENV", "production");
  const files = new Set<string>();
  await build({
    root: join(root, "app"),
    logLevel: "silent",
    // A small picture is otherwise written into the code that uses it, and its file is named nowhere.
    build: { write: false, assetsInlineLimit: 0 },
    plugins: [collectSourceFiles(files)],
  });
  return [...files].map((file) => normalizePath(relative(root, file)));
}
