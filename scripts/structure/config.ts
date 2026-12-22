// Reads structure.config.json: which folder is which layer, and what each layer may import.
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
 * The app has the same list as the type `LayerName` in `@app/core`. A script runs before the packages are checked,
 * so it does not lean on them; a test compares this list with the module list instead.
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

/** Everything the structure check has to be told about this repository. */
export interface StructureConfig {
  readonly layers: readonly Layer[];
  /** Files and folders that belong to no layer: they may import every layer, and no layer may import them. */
  readonly noLayer: readonly string[];
  /** Files that something other than an import starts: a page, a command. */
  readonly entries: readonly string[];
  /** Documents that must exist, each with the most lines it may have. */
  readonly documents: ReadonlyMap<string, number>;
}

const CONFIG_KEYS = ["layers", "noLayer", "entries", "documents"];
const LAYER_KEYS = ["name", "path", "mayImport"];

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
