// Reads structure.config.json: which folder is which layer, who may import what, and which findings still wait.
// A misspelt key or layer name would switch a rule off without a sound, so the loader refuses both.
import { posix } from "node:path";
import { ExpectedFailure } from "../shared/expected-failure.ts";
import { isListOfTexts, isObject, parseObject } from "../shared/json.ts";

/** Where the settings are, seen from the root of the repository. */
export const CONFIG_FILE = "structure.config.json";

/**
 * The six layers, by the words of docs/GLOSSARY.md.
 *
 * @remarks
 * The app has the same list as the type `LayerName` in `@app/core`. The structure check judges that package too, so it
 * does not lean on it; a test compares this list with the module plan instead.
 */
export const LAYER_NAMES = ["core", "platform", "engine", "shell", "feature", "edge"] as const;

/** Names one of the six layers. */
export type LayerName = (typeof LAYER_NAMES)[number];

/** One layer: a folder, and the layers its files may import. */
export interface Layer {
  readonly name: LayerName;
  /** The folder, seen from the root: `packages/core`. */
  readonly path: string;
  readonly mayImport: readonly LayerName[];
}

/** A finding about a whole file that a coming task will settle. Until then it is shown and does not fail. */
export interface AwaitedFinding {
  /** The name of the rule, as the report prints it: `dead files`. */
  readonly rule: string;
  readonly file: string;
  /** What settles it: a task of docs/PLAN.md, `T-11`, or the module whose draft is not used yet, `edge.relay`. */
  readonly task: string;
}

/** Everything the structure check has to be told about this repository. */
export interface StructureConfig {
  readonly layers: readonly Layer[];
  /** Files and folders that belong to no layer: they may import every layer, and no layer may import them. */
  readonly noLayer: readonly string[];
  /** Files that something other than an import starts: a page, a command. */
  readonly entries: readonly string[];
  /** Documents that must exist, each with the most lines it may have. */
  readonly documents: ReadonlyMap<string, number>;
  /**
   * Each outside library that ships, with the only places that may import it. Most have one, their host folder. The name is
   * a package, one part of a package when only that is open, or the path of one file of a copied library.
   */
  readonly libraries: ReadonlyMap<string, readonly string[]>;
  readonly awaited: readonly AwaitedFinding[];
}

const CONFIG_KEYS = ["layers", "noLayer", "entries", "documents", "libraries", "awaited"];
const LAYER_KEYS = ["name", "path", "mayImport"];
/** A task or the id of a module. */
const SETTLED_BY = /^(T-\d+|[a-z]+\.[a-z][a-z\d-]*)$/;
const AWAITED_KEYS = ["rule", "file", "task"];

/**
 * Returns the settings in the text of `structure.config.json`.
 *
 * @throws {@link ExpectedFailure} when the text is not JSON, a key or a layer name is unknown, a layer is missing or
 * declared twice, or a value has the wrong shape. The message names the place and the fix.
 */
export function parseConfig(text: string): StructureConfig {
  const config = parseObject(text, {
    name: CONFIG_FILE,
    nextStep: "repair the text; the last working version is in git",
  });
  refuseUnknownKeys(config, CONFIG_KEYS, "the settings");
  return {
    layers: readLayers(config["layers"]),
    noLayer: readPaths(config["noLayer"], '"noLayer"'),
    entries: readPaths(config["entries"], '"entries"'),
    documents: readDocuments(config["documents"]),
    libraries: readLibraries(config["libraries"]),
    awaited: readAwaited(config["awaited"]),
  };
}

function readLayers(value: unknown): readonly Layer[] {
  if (!Array.isArray(value)) refuse('"layers" must be a list with one object per layer');
  const layers = value.map((layer: unknown, index) => readLayer(layer, index + 1));
  for (const name of LAYER_NAMES) {
    const count = layers.filter((layer) => layer.name === name).length;
    if (count !== 1) {
      refuse(`"layers" must declare "${name}" once, it declares it ${String(count)} times`);
    }
  }
  return layers;
}

function readLayer(value: unknown, position: number): Layer {
  const place = `layer ${String(position)} in "layers"`;
  if (!isObject(value)) refuse(`${place} must be an object with ${quoteAll(LAYER_KEYS)}`);
  refuseUnknownKeys(value, LAYER_KEYS, place);
  const { mayImport } = value;
  if (!Array.isArray(mayImport)) refuse(`${place} needs "mayImport", a list of layer names`);
  return {
    name: readLayerName(value["name"], `"name" of ${place}`),
    path: readPath(value["path"], `"path" of ${place}`),
    mayImport: mayImport.map((name: unknown) => readLayerName(name, `"mayImport" of ${place}`)),
  };
}

function readLayerName(value: unknown, place: string): LayerName {
  const known = LAYER_NAMES.find((name) => name === value);
  if (known === undefined) {
    refuse(`${place} says ${show(value)}, which is no layer. Use one of ${quoteAll(LAYER_NAMES)}`);
  }
  return known;
}

function readPaths(value: unknown, place: string): readonly string[] {
  if (!isListOfTexts(value)) refuse(`${place} must be a list of paths from the root`);
  return value.map((path) => readPath(path, place));
}

function readPath(value: unknown, place: string): string {
  if (typeof value !== "string" || !isPlainPath(value)) {
    refuse(`${place} says ${show(value)}. Write the path from the root, like "packages/core"`);
  }
  return value;
}

/** Paths are compared as text, so each may be written in one way only: no "./", "..", "//" or "/" at the end. */
function isPlainPath(path: string): boolean {
  return posix.join("/", path) === `/${path}` && path !== "" && !path.endsWith("/");
}

function readDocuments(value: unknown): ReadonlyMap<string, number> {
  if (!isObject(value)) refuse('"documents" must be an object, like { "AGENTS.md": 60 }');
  return new Map(
    Object.entries(value).map(([path, limit]) => {
      if (typeof limit !== "number" || !Number.isInteger(limit) || limit < 1) {
        refuse(`"documents" gives "${path}" ${show(limit)}. Write the most lines it may have`);
      }
      return [path, limit];
    }),
  );
}

function readLibraries(value: unknown): ReadonlyMap<string, readonly string[]> {
  if (!isObject(value)) refuse('"libraries" must be an object, like { "zod": ["packages/core"] }');
  return new Map(
    Object.entries(value).map(([name, places]) => {
      const place = `"${name}" in "libraries"`;
      const folders = readPaths(places, place);
      if (folders.length === 0) refuse(`${place} names no folder. Write the one that wraps it`);
      return [name, folders];
    }),
  );
}

function readAwaited(value: unknown): readonly AwaitedFinding[] {
  if (!Array.isArray(value)) refuse('"awaited" must be a list, empty when nothing waits');
  return value.map((finding: unknown, index) => {
    const place = `finding ${String(index + 1)} in "awaited"`;
    if (!isObject(finding)) refuse(`${place} must be an object with ${quoteAll(AWAITED_KEYS)}`);
    refuseUnknownKeys(finding, AWAITED_KEYS, place);
    const { rule, file, task } = finding;
    if (typeof rule !== "string") refuse(`${place} needs "rule", the name in the report`);
    // Without a task nobody would come back to it.
    if (typeof task !== "string" || !SETTLED_BY.test(task)) {
      refuse(
        `"task" of ${place} says ${show(task)}. Name what settles it: a task, like "T-11", or a drafted module, like "edge.relay"`,
      );
    }
    return { rule, file: readPath(file, `"file" of ${place}`), task };
  });
}

function refuseUnknownKeys(
  value: Readonly<Record<string, unknown>>,
  known: readonly string[],
  place: string,
): void {
  const unknown = Object.keys(value).find((key) => !known.includes(key));
  if (unknown !== undefined) {
    refuse(`${place} has the unknown key "${unknown}". The keys are ${quoteAll(known)}`);
  }
}

function refuse(problem: string): never {
  throw new ExpectedFailure(`${CONFIG_FILE}: ${problem}.`);
}

function show(value: unknown): string {
  return value === undefined ? "nothing" : JSON.stringify(value);
}

function quoteAll(words: readonly string[]): string {
  return words.map((word) => `"${word}"`).join(", ");
}
