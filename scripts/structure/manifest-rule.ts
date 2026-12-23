// The rule that makes the others between modules (module-rules.ts) see every module, and see it once.
import { posix } from "node:path";
import { moduleOf, type Module } from "./modules.ts";
import { filesBehindDoors } from "./packages.ts";
import { isInside } from "./paths.ts";
import { layerOf, type Repository, type SourceFile } from "./repository.ts";
import { describeFile, type Finding, type Rule } from "./rule.ts";

/** The layers in which every file is part of a module. Elsewhere some are shared: `edge/src/routes`. */
const LAYERS_OF_MODULES: readonly string[] = ["shell", "feature"];

/**
 * Whatever has a door is a module, and a module has a manifest under its own name.
 *
 * @remarks
 * `module.ts` is how the check knows a module. Without it a folder would escape every rule between modules; with the
 * name of another module, or inside its folder, it would pass for that one.
 */
export const manifestForEveryModule: Rule = {
  name: "a manifest for every module",
  find: (repository) => [
    ...findHomelessFiles(repository),
    ...repository.modules.flatMap((module) => {
      const problem = judgeManifest(module, repository);
      return problem === undefined ? [] : [describeFile(`${module.folder}/module.ts`, problem)];
    }),
  ],
};

function findHomelessFiles({ sources, modules, workspace }: Repository): readonly Finding[] {
  const namedDoors = filesBehindDoors(workspace.packages, (door) => door !== "");
  // The door "." opens a whole package, so it belongs to no module.
  const packageDoors = filesBehindDoors(workspace.packages, (door) => door === "");
  // Modules are what a layer is made of. A door to a file in no layer, such as app/build, is only for what builds the app.
  const isDoor = ({ path, layer, isTest }: SourceFile): boolean =>
    layer !== undefined &&
    (namedDoors.has(path) ||
      (posix.basename(path) === "index.ts" && !isTest && !packageDoors.has(path)));
  return sources
    .filter((source) => LAYERS_OF_MODULES.includes(source.layer?.name ?? "") || isDoor(source))
    .filter(({ path }) => moduleOf(path, modules) === undefined)
    .map(({ path }) =>
      describeFile(
        path,
        "is in no module. Move it into the folder of one, or make its own folder a module: write module.ts there, " +
          "with defineModule (docs/PLAN.md §3). A folder that modules share has no index.ts: name the file for what " +
          "it holds.",
      ),
    );
}

/** Says what is wrong with a manifest, or `undefined` when it is fine. */
function judgeManifest(
  { folder, id }: Module,
  { modules, config }: Repository,
): string | undefined {
  const outer = modules.find((other) => other.folder !== folder && isInside(folder, other.folder));
  if (outer !== undefined) {
    return `lies inside another module, ${outer.folder}. Move the folder out, or delete one of the two module.ts.`;
  }
  const nameOf = (place: string): string =>
    `${layerOf(place, config)?.name ?? ""}.${posix.basename(place)}`;
  if (id !== nameOf(folder)) {
    return `says "${id}". Write "${nameOf(folder)}": the layer and the folder.`;
  }
  // Compared by folder: a manifest that carries this name by mistake is reported by the line above.
  const first = modules.find((other) => nameOf(other.folder) === id);
  if (first === undefined || first.folder === folder) return undefined;
  return `says "${id}", but ${first.folder} has that name already. Rename one of the two folders.`;
}
