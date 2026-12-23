// The rules about the web of all imports: files that import each other in a circle, and files nobody imports.
import { isCopiedLibraryFile } from "../shared/copied-library.ts";
import { filesBehindDoors } from "./packages.ts";
import { isToolSettings } from "./paths.ts";
import type { Repository, SourceFile } from "./repository.ts";
import { describeFile, type Rule } from "./rule.ts";

/** Which files a file loads when it runs. */
type ImportGraph = ReadonlyMap<string, ReadonlySet<string>>;

/**
 * No file reaches itself by following imports.
 *
 * @remarks
 * Types are left out: they are gone before the program runs. So are addresses: a worker is a program of its own and
 * may share a constant with the file that starts it. A later load, `import("…")`, counts: neither file can then be
 * understood, tested or removed without the other.
 */
export const importCycles: Rule = {
  name: "import cycles",
  find: ({ sources }) =>
    findCycles(buildGraph(sources)).map((cycle) => ({
      text:
        `${[...cycle, cycle[0]].join(" → ")}: these files need each other. ` +
        "Move what they share into a file of its own that imports none of them.",
    })),
};

/** Every file is imported by more than its own test, or something outside the code starts it. */
export const deadFiles: Rule = {
  name: "dead files",
  find: (repository) => {
    const alive = listImportedFiles(repository);
    return repository.sources
      .filter((source) => !alive.has(source.path) && !isStartedFromOutside(source, repository))
      .map(({ path }) =>
        describeFile(
          path,
          "is imported by nothing but tests. Import it or delete it. When only tests need it, move it into a folder " +
            'test/; when a page or a command starts it, add it to "entries" in structure.config.json.',
        ),
      );
  },
};

/**
 * Returns the circles met while following the imports, each as its files in order.
 *
 * @remarks
 * The list is empty exactly when there is no circle. In a dense tangle a circle made only of files already followed
 * is not listed; it shows once the others are gone.
 */
export function findCycles(graph: ImportGraph): readonly (readonly string[])[] {
  const cycles: (readonly string[])[] = [];
  const followed = new Set<string>();
  const follow = (path: string, trail: readonly string[]): void => {
    const start = trail.indexOf(path);
    // The files of the trail before the circle only lead to it.
    if (start !== -1) {
      cycles.push(trail.slice(start));
      return;
    }
    if (followed.has(path)) return;
    for (const next of graph.get(path) ?? []) follow(next, [...trail, path]);
    followed.add(path);
  };
  for (const path of graph.keys()) follow(path, []);
  return cycles;
}

function buildGraph(sources: readonly SourceFile[]): ImportGraph {
  return new Map(
    sources.map(({ path, imports }) => [
      path,
      new Set(
        imports.flatMap(({ form, file }) => (form === "code" && file !== undefined ? [file] : [])),
      ),
    ]),
  );
}

function listImportedFiles({ sources, workspace }: Repository): ReadonlySet<string> {
  const doors = filesBehindDoors(workspace.packages, () => true);
  const imported = sources
    .filter(({ isTest }) => !isTest)
    .flatMap(({ path, imports }) =>
      // A file that imports only itself is as dead as one nobody imports.
      imports.flatMap(({ file }) => (file === undefined || file === path ? [] : [file])),
    );
  return new Set([...doors, ...imported]);
}

/**
 * A test is started by Vitest or Playwright, the settings of a tool by that tool; `*.d.ts` is read by the compiler. The
 * untouched files of a copied library are read by `pnpm copied:write`.
 */
function isStartedFromOutside({ path, isTest }: SourceFile, { config }: Repository): boolean {
  return (
    isTest ||
    isToolSettings(path) ||
    path.endsWith(".d.ts") ||
    isCopiedLibraryFile(path) ||
    config.entries.includes(path)
  );
}
