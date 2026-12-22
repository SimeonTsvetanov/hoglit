// The rules about one import at a time: which layer it reaches, by which way, and whether anybody can tell.
import { packageOf, type WorkspacePackage } from "./packages.ts";
import { isSourcePath } from "./paths.ts";
import { layerOf, type Repository, type ResolvedImport, type SourceFile } from "./repository.ts";
import { isFreeTest, judgeEveryImport, type Rule } from "./rule.ts";

/** An import goes only to a layer that structure.config.json allows. */
export const layerBoundaries: Rule = {
  name: "layer boundaries",
  level: "FAIL",
  find: judgeEveryImport(judgeDirection),
};

/** Another package is entered through one of its doors: never by a path, never past the doors. */
export const packageDoors: Rule = {
  name: "package doors",
  level: "FAIL",
  find: judgeEveryImport(judgeDoor),
};

/** Every import can be followed, or the two rules above would be blind to it. */
export const readableImports: Rule = {
  name: "readable imports",
  level: "FAIL",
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

function judgeDirection(
  { target, form }: ResolvedImport,
  { layer }: SourceFile,
  { config }: Repository,
): string | undefined {
  if (layer === undefined || target.kind !== "ours") return undefined;
  const reached = layerOf(target.path, config);
  if (reached === undefined) {
    // The address of a sample book or a picture is data. The address of a script starts code.
    if (form === "address" && !isSourcePath(target.path)) return undefined;
    return (
      `${target.path} belongs to no layer, so ${layer.name} may not import it. ` +
      "Move what you need into a layer, or let it arrive as an argument."
    );
  }
  if (reached === layer || layer.mayImport.includes(reached.name)) return undefined;
  const allowed = layer.mayImport.length === 0 ? "no other layer" : layer.mayImport.join(", ");
  return (
    `${layer.name} may not import ${reached.name}; it may import ${allowed}. ` +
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
  // One mistake, one line: an import that is not allowed at all needs no advice about its door.
  if (judgeDirection(imported, from, repository) !== undefined) return undefined;
  const { packages } = repository.workspace;
  const reached = packageOf(target.path, packages);
  if (reached === undefined) return undefined;
  if (target.way === "inside") {
    return `this is the inside of ${reached.name}, not a door. ${adviseDoor(reached)}`;
  }
  if (reached === packageOf(from.path, packages)) return undefined;
  return `the path leaves its own package and enters ${reached.name} from behind. ${adviseDoor(reached)}`;
}

function adviseDoor({ doors, folder }: WorkspacePackage): string {
  const open = [...doors.keys()].map((door) => `"${door}"`).join(", ");
  return (
    `${open === "" ? "It has no door yet" : `Import ${open}`}; ` +
    `a new door is a line under "exports" in ${folder}/package.json.`
  );
}
