// The rules about one import at a time: which layer it reaches, by which way, and whether anybody can tell.
import { packageOf, type WorkspacePackage } from "./packages.ts";
import { isInside, isSourcePath, isTestPath, isToolSettings } from "./paths.ts";
import { layerOf, type Repository, type ResolvedImport, type SourceFile } from "./repository.ts";
import { isFreeTest, judgeEveryImport, type Rule } from "./rule.ts";

/** An import goes only to a layer that structure.config.json allows. */
export const layerBoundaries: Rule = {
  name: "layer boundaries",
  find: judgeEveryImport(judgeDirection),
};

/** Another package is entered through one of its doors: never by a path, never past the doors. */
export const packageDoors: Rule = {
  name: "package doors",
  find: judgeEveryImport(judgeDoor),
};

/**
 * An outside library that ships is imported only in its host folder, which wraps it (PLAN §4), so that replacing the
 * library changes one folder.
 */
export const hostFolders: Rule = {
  name: "host folders",
  find: judgeEveryImport(({ target }, from, { config, workspace }) => {
    const ships =
      !from.isTest &&
      !isToolSettings(from.path) &&
      packageOf(from.path, workspace.packages) !== undefined;
    if (target.kind !== "outside" || !ships) return undefined;
    const hosts = config.libraries.get(target.library);
    if (hosts === undefined) {
      return (
        `nobody has decided who may import ${target.library}. Name it under "libraries" in structure.config.json, ` +
        "with the one folder that wraps it."
      );
    }
    if (hosts.some((host) => isInside(from.path, host))) return undefined;
    return (
      `only ${hosts.join(", ")} may import ${target.library}. Use what is offered there, or add what is missing ` +
      "there. When the library is part of the language of this layer too (docs/PLAN.md §4), add the folder under " +
      '"libraries" in structure.config.json.'
    );
  }),
};

/** Every import can be followed, or the other rules would be blind to it. */
export const readableImports: Rule = {
  name: "readable imports",
  find: judgeEveryImport(({ target }, from) => {
    if (isFreeTest(from)) return undefined;
    if (target.kind === "unknown") {
      return (
        "no package.json asks for it. Declare the package there, or, when this leads to a file of ours, write " +
        "its path or its package name instead, so that its layer can be seen."
      );
    }
    // Only a layer has something to hide here. A script may load what it is told to; tests do not ship.
    if (target.kind === "computed" && from.layer !== undefined && !from.isTest) {
      return "the whole path does not stand here, so its layer cannot be checked. Write it out as one text.";
    }
    return undefined;
  }),
};

/**
 * Says why a layer may not import what it reaches, or `undefined` when it may.
 *
 * @remarks
 * Other rules ask first and stay silent then: one mistake, one line.
 */
export function judgeDirection(
  { target, form }: ResolvedImport,
  { layer }: SourceFile,
  { config }: Repository,
): string | undefined {
  if (layer === undefined || target.kind !== "ours") return undefined;
  const reachedLayer = layerOf(target.path, config);
  if (reachedLayer === undefined) {
    // The address of a picture is data. The address of a script starts code. A sample is asked for at the door of its shelf.
    if (form === "address" && !isSourcePath(target.path)) return undefined;
    // The sample shelf is a package of test code outside the layers. The rule "test code" keeps it away from what ships.
    if (target.way === "door" && isTestPath(target.path)) return undefined;
    return (
      `${target.path} belongs to no layer, so ${layer.name} may not import it. ` +
      "Move what you need into a layer, or let it arrive as an argument."
    );
  }
  if (reachedLayer === layer || layer.mayImport.includes(reachedLayer.name)) return undefined;
  const allowed = layer.mayImport.length === 0 ? "no other layer" : layer.mayImport.join(", ");
  return (
    `${layer.name} may not import ${reachedLayer.name}; it may import ${allowed}. ` +
    "Move the shared part to a layer both may import, or let it arrive as an argument."
  );
}

function judgeDoor(
  imported: ResolvedImport,
  from: SourceFile,
  repository: Repository,
): string | undefined {
  const { target } = imported;
  if (target.kind !== "ours" || target.way === "door" || isFreeTest(from)) return undefined;
  if (judgeDirection(imported, from, repository) !== undefined) return undefined;
  const { packages } = repository.workspace;
  const reachedPackage = packageOf(target.path, packages);
  if (reachedPackage === undefined) return undefined;
  if (target.way === "inside") {
    return `this is the inside of ${reachedPackage.name}, not a door. ${adviseDoor(reachedPackage)}`;
  }
  if (reachedPackage === packageOf(from.path, packages)) return undefined;
  return `the path leaves its own package and enters ${reachedPackage.name} from behind. ${adviseDoor(reachedPackage)}`;
}

function adviseDoor({ doors, folder }: WorkspacePackage): string {
  const open = [...doors.keys()].map((door) => `"${door}"`).join(", ");
  return (
    `${open === "" ? "It has no door yet" : `Import ${open}`}; ` +
    `a new door is a line under "exports" in ${folder}/package.json.`
  );
}
