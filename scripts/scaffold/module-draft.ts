// Makes the draft of a module: its folder, and the lines that make the rest of the repository know it.
import { posix } from "node:path";
import { APP_LANGUAGES, type ModuleId } from "@app/core/contracts";
import { ExpectedFailure } from "../shared/expected-failure.ts";
import { moduleFolder, splitModuleId } from "../shared/module-folders.ts";
import { CONFIG_FILE } from "../structure/config.ts";
import { deadFiles } from "../structure/import-graph.ts";
import { addAwaited, addDoor, addToList } from "./add-line.ts";
import { type Draft, relativeImport, type RepositoryFiles } from "./draft.ts";
import { writeCard } from "./module-card.ts";
import { LAYER_RULES, rulesOf } from "./module-layers.ts";
import { manifestName, PUBLIC_SENTENCE, wordsName, writeManifest } from "./module-manifest.ts";
import { findPlanned, type PlannedModule } from "./module-plan.ts";
import { fillTemplate } from "./template.ts";

const MODULE_LIST = "app/src/modules.ts";
/** The order of `MODULES`: the layers that the app loads, as `LAYER_RULES` lists them. */
const LAYERS_IN_LIST = Object.entries(LAYER_RULES)
  .filter(([, { isInModuleList }]) => isInModuleList)
  .map(([layer]) => layer);

/**
 * Makes the draft of a module that the module plan names.
 *
 * @throws {@link ExpectedFailure} when the module plan does not name it, or its folder is there already.
 */
export function draftModule(
  id: ModuleId,
  plan: readonly PlannedModule[],
  files: RepositoryFiles,
): Draft {
  const planned = findPlanned(id, plan);
  const folder = moduleFolder(id);
  if (files.exists(folder)) {
    throw new ExpectedFailure(
      `${id} has its folder already, ${folder}: go on there. Nothing was written.`,
    );
  }
  const { isDoorAwaited, isInModuleList, note, package: ownPackage } = rulesOf(id);
  return {
    name: id,
    newFiles: draftFolder(planned),
    changedFiles: {
      ...(ownPackage && openDoor(ownPackage.folder, id, files)),
      ...(isInModuleList && listModule(id, files)),
      ...(isDoorAwaited && announceDoor(id, files)),
    },
    note,
  };
}

/** Writes the files of the module itself: path → text. */
function draftFolder(planned: PlannedModule): Readonly<Record<string, string>> {
  const { id, what } = planned;
  const { name } = splitModuleId(id);
  const { fieldGroups, testFolder, package: ownPackage } = rulesOf(id);
  const folder = moduleFolder(id);
  const testPath = testFolder === undefined ? folder : `${testFolder}/${name}`;
  const door = importAddress(id, testPath);
  const values = { id, exportName: manifestName(id) };
  return {
    [`${folder}/module.ts`]: writeManifest(planned),
    [`${folder}/index.ts`]: fillTemplate("module/index.ts", {
      ...values,
      entrance: ownPackage === undefined ? "the one file others import" : `imported as "${door}"`,
    }),
    [`${folder}/README.md`]: writeCard(planned, rulesOf(id)),
    [`${testPath}/module.test.ts`]: fillTemplate("module/module.test.ts", {
      ...values,
      door,
      promise: JSON.stringify(`does what the module plan says: ${what}`),
    }),
    ...(fieldGroups.includes("words") ? draftWords(planned, folder) : {}),
  };
}

/** Returns the address under which a file of another folder imports the module: its package door, or a path. */
function importAddress(id: ModuleId, fromFolder: string): string {
  const { name } = splitModuleId(id);
  const { package: ownPackage } = rulesOf(id);
  return ownPackage === undefined
    ? relativeImport(fromFolder, `${moduleFolder(id)}/index.ts`)
    : `${ownPackage.name}/${name}`;
}

/** The public sentence is marked, because a word file has no comments and half of these two are not in their language yet. */
function draftWords({ id, what }: PlannedModule, folder: string): Readonly<Record<string, string>> {
  const text = JSON.stringify({ [PUBLIC_SENTENCE]: `TODO: ${what}` });
  const files = APP_LANGUAGES.map(
    (language) => `${language}: () => import("./words/${language}.json"),`,
  );
  return {
    [`${folder}/words.ts`]: fillTemplate("module/words.ts", {
      id,
      wordsName: wordsName(id),
      files: files.join("\n"),
    }),
    ...Object.fromEntries(
      APP_LANGUAGES.map((language) => [`${folder}/words/${language}.json`, text]),
    ),
  };
}

function openDoor(
  packageFolder: string,
  id: ModuleId,
  files: RepositoryFiles,
): Readonly<Record<string, string>> {
  const path = `${packageFolder}/package.json`;
  const { name } = splitModuleId(id);
  const file = relativeImport(packageFolder, `${moduleFolder(id)}/index.ts`);
  const door = { name: `./${name}`, file };
  return { [path]: addDoor({ path, text: files.read(path) }, door) };
}

/** Tells the structure check that a door is not forgotten: the author of the draft still writes what imports it. */
function announceDoor(id: ModuleId, files: RepositoryFiles): Readonly<Record<string, string>> {
  const settings = { path: CONFIG_FILE, text: files.read(CONFIG_FILE) };
  const finding = { rule: deadFiles.name, file: `${moduleFolder(id)}/index.ts`, task: id };
  return { [CONFIG_FILE]: addAwaited(settings, finding) };
}

function listModule(id: ModuleId, files: RepositoryFiles): Readonly<Record<string, string>> {
  const item = manifestName(id);
  return addToList(files, {
    path: MODULE_LIST,
    list: "MODULES",
    item,
    isBefore: (existing) => comesBefore(existing, item),
    names: `{ ${item} }`,
    address: importAddress(id, posix.dirname(MODULE_LIST)),
  });
}

/** Says whether a line of `MODULES` belongs before another: by layer, then by the alphabet. */
function comesBefore(existing: string, added: string): boolean {
  const place = (item: string): number =>
    LAYERS_IN_LIST.findIndex((layer) => item.startsWith(layer));
  if (place(existing) === -1) return false; // because a line that is no manifest says nothing about the order
  if (place(existing) !== place(added)) return place(existing) < place(added);
  return existing < added;
}
