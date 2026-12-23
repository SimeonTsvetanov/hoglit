// Finds the modules that are built and loads what they say about themselves. A module is a folder with a manifest,
// `module.ts`; there is no list to keep. Its door, `index.ts`, gives the manifest and its kinds of records.
import { join, posix } from "node:path";
import { pathToFileURL } from "node:url";
import type { FactKind, ModuleManifest, RecordKind } from "@app/core/contracts";
import { ExpectedFailure } from "../shared/expected-failure.ts";
import { isListOfTexts, isObject } from "../shared/json.ts";
import type { Layer } from "../structure/config.ts";
import { isInside, isTestPath } from "../structure/paths.ts";

/** A kind of stored record or fact, with the name it is exported under. */
export interface ExportedKind {
  readonly exportName: string;
  readonly kind: RecordKind<unknown> | FactKind<unknown>;
}

/** A module that has a manifest. */
export interface BuiltModule {
  /** Its folder, seen from the root: `packages/platform/src/storage`. */
  readonly folder: string;
  readonly manifest: ModuleManifest;
  readonly kinds: readonly ExportedKind[];
}

/** Says of each field whether a value has the form that the field asks for. */
type FieldForms = Readonly<Record<string, (value: unknown) => boolean>>;

/** Where to look for modules. */
interface Search {
  /** The root of the repository, as a path on this computer. */
  readonly root: string;
  /** Every file of the repository, seen from the root. */
  readonly paths: readonly string[];
  readonly layers: readonly Layer[];
}

/**
 * Loads every module of the repository, in the order of the paths.
 *
 * @throws {@link ExpectedFailure} when a `module.ts` has no door beside it, or its door cannot be loaded or does not
 * export the manifest. A module left out in silence would be missing from every document.
 */
export async function loadBuiltModules({
  root,
  paths,
  layers,
}: Search): Promise<readonly BuiltModule[]> {
  const found = paths
    .filter((path) => posix.basename(path) === "module.ts" && !isTestPath(path))
    .flatMap((path) => {
      const layer = layers.find((candidate) => isInside(path, candidate.path));
      return layer === undefined ? [] : [{ folder: posix.dirname(path), layer }];
    });
  return Promise.all(
    found.map(async ({ folder, layer }) => {
      const door = `${folder}/index.ts`;
      const offered = await loadDoor(root, door, paths.includes(door));
      const id = `${layer.name}.${posix.basename(folder)}`;
      return { folder, manifest: readManifest(offered, id, folder), kinds: listKinds(offered) };
    }),
  );
}

/** Returns everything a door exports, by name. */
async function loadDoor(
  root: string,
  door: string,
  exists: boolean,
): Promise<Readonly<Record<string, unknown>>> {
  if (!exists) {
    throw new ExpectedFailure(
      `${door} is missing, although module.ts is there: add the door and export the manifest from it.`,
    );
  }
  try {
    const offered: unknown = await import(pathToFileURL(join(root, door)).href);
    return offered as Readonly<Record<string, unknown>>; // because an import gives an object, name → value
  } catch (cause) {
    // TODO(T-15): Node cannot load a .tsx file, so the first door with a screen part needs a loader here.
    throw new ExpectedFailure(
      `${door} cannot be loaded: ${cause instanceof Error ? cause.message : String(cause)}. ` +
        "Repair it; Node loads a door as it is, so at its top it cannot import a .tsx or a style file.",
      { cause },
    );
  }
}

/** The name and the id both follow from the folder, so a copied manifest that was not changed is noticed. */
function readManifest(
  offered: Readonly<Record<string, unknown>>,
  id: string,
  folder: string,
): ModuleManifest {
  const name = id.replace(/[.-](.)/g, (_, first: string) => first.toUpperCase());
  const manifest = offered[name];
  if (manifest === undefined) {
    throw new ExpectedFailure(
      `${folder}/index.ts does not export the manifest of ${id}: name it ${name} in module.ts and write ` +
        `export { ${name} } from "./module.ts"; in the door.`,
    );
  }
  if (!isManifest(manifest)) {
    throw new ExpectedFailure(
      `${name} in ${folder}/module.ts is not a manifest: write it with defineModule from "@app/core/contracts", and ` +
        "`pnpm typecheck` names the wrong field.",
    );
  }
  if (manifest.id !== id) {
    throw new ExpectedFailure(
      `${folder}/module.ts says it is ${manifest.id}, but its folder is the place of ${id}: correct the id or move ` +
        "the folder.",
    );
  }
  return manifest;
}

/** The fields of every manifest that the documents read, each with its form. */
const FIELDS: FieldForms = {
  id: isText,
  what: isText,
  wave: (value) => typeof value === "number",
  needs: isListOfTexts,
};
/** The same for the fields that only some layers have. */
const FIELDS_OF_SOME_LAYERS: FieldForms = {
  emits: isListOfTexts,
  hears: isObject,
  slots: isObject,
  switchedOff: (value) => value === "never" || (isObject(value) && isText(value["readerNotices"])),
};

/** The compiler checks every field of a manifest, but later: `verify` starts with this command. */
function isManifest(value: unknown): value is ModuleManifest {
  return (
    isObject(value) &&
    Object.entries(FIELDS).every(([field, hasForm]) => hasForm(value[field])) &&
    Object.entries(FIELDS_OF_SOME_LAYERS).every(
      ([field, hasForm]) => !(field in value) || hasForm(value[field]),
    )
  );
}

function isText(value: unknown): boolean {
  return typeof value === "string";
}

function listKinds(offered: Readonly<Record<string, unknown>>): readonly ExportedKind[] {
  return Object.entries(offered).flatMap(([exportName, value]) =>
    isKind(value) ? [{ exportName, kind: value }] : [],
  );
}

/** Only `defineRecord` and `defineFact` make a value with `keeps`, so that field alone tells a kind. */
function isKind(value: unknown): value is ExportedKind["kind"] {
  return isObject(value) && (value["keeps"] === "latest" || value["keeps"] === "all");
}
