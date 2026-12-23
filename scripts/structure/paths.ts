// Questions about paths. Every path in the structure check starts at the root of the repository and uses "/".

const SOURCE_FILE = /\.[cm]?[jt]sx?$/;
const TEST_NAME = /\.(test|spec|fixture)\.[cm]?[jt]sx?$/;
const TOOL_SETTINGS = /\.config\.[cm]?[jt]s$/;
const SHIPPED_FOLDER = /(^|\/)src\//;
const TEST_FOLDER = /(^|\/)(tests?|e2e)\//;
/** The sample shelf: books and texts for tests, and the code that hands them out (samples/README.md). */
const SAMPLE_SHELF = "samples";

/** Says whether a path is a place or lies inside it: "packages/core-extra" is not inside `packages/core`. */
export function isInside(path: string, place: string): boolean {
  return path === place || path.startsWith(`${place}/`);
}

/** Says whether a path is TypeScript or JavaScript. */
export function isSourcePath(path: string): boolean {
  return SOURCE_FILE.test(path);
}

/**
 * Says whether a path holds the settings of a tool, such as `vite.config.ts`. The tool reads it; nothing ships it.
 *
 * @remarks
 * No tool looks for its settings below a `src/`: there "limits.config.ts" is code like any other.
 */
export function isToolSettings(path: string): boolean {
  return TOOL_SETTINGS.test(path) && !SHIPPED_FOLDER.test(path);
}

/** Says whether a path is a test, a fixture, or anything in a folder of tests or on the sample shelf. */
export function isTestPath(path: string): boolean {
  return TEST_NAME.test(path) || TEST_FOLDER.test(path) || isInside(path, SAMPLE_SHELF);
}
