// The rules between modules: how one is entered, who may use whom, and where a body may be chosen. What makes a module
// stands in manifest-rule.ts; what the layers and the packages already forbid is reported by import-rules.ts alone.
import { judgeDirection } from "./import-rules.ts";
import { moduleOf } from "./modules.ts";
import { filesBehindDoors, packageOf } from "./packages.ts";
import { isInside, isTestPath } from "./paths.ts";
import { layerOf, type Repository, type ResolvedImport, type SourceFile } from "./repository.ts";
import { judgeEveryImport, reachedPath, type Rule } from "./rule.ts";

/** The files that put the app together and choose its bodies: `main.web.ts`, `main.android.ts`. */
const COMPOSITION_ROOT = /^app\/src\/main\.[a-z]+\.ts$/;
/** Every manifest is written with it, so another need always brings it along (`ManifestBase` in `@app/core/contracts`). */
const NEEDED_BY_ALL = "core.contracts";

/** Inside one package a module is entered through its `index.ts`. From another package, "package doors" decides. */
export const moduleDoors: Rule = {
  name: "module doors",
  find: judgeEveryImport(judgeModuleDoor),
};

/** A feature never imports another one, so that each can be switched off or deleted alone. Its tests neither. */
export const separateFeatures: Rule = {
  name: "separate features",
  find: judgeEveryImport((imported, from, repository) => {
    if (!isBetweenFeatures(imported, from, repository)) return undefined;
    return (
      "a feature never imports another feature, because each has to work when the other is deleted. " +
      "Send an event, or move the shared part to the shell."
    );
  }),
};

/** A module uses only the modules that its manifest names, or the registry and the documents would not know. */
export const needs: Rule = {
  name: "needs",
  find: judgeEveryImport((imported, from, repository) => {
    const { target } = imported;
    const ownModule = moduleOf(from.path, repository.modules);
    // A test may borrow a module to try its own with.
    if (ownModule === undefined || from.isTest || target.kind !== "ours") return undefined;
    if (isJudgedElsewhere(imported, from, repository)) return undefined;
    const reachedModule = moduleOf(target.path, repository.modules);
    if (reachedModule === undefined || reachedModule === ownModule) return undefined;
    const { id, needs: named, folder } = ownModule;
    if (named.includes(reachedModule.id)) return undefined;
    if (reachedModule.id === NEEDED_BY_ALL && named.length > 0) return undefined;
    return (
      `${id} does not name ${reachedModule.id} as a need. Add it to "needs" in ${folder}/module.ts, ` +
      "or do without it."
    );
  }),
};

/** Only a composition root chooses a body. Everything else asks for the port and works with any body. */
export const bodies: Rule = {
  name: "bodies",
  find: judgeEveryImport((imported, from, repository) => {
    const path = reachedPath(imported);
    if (path === undefined || !isBody(path, repository)) return undefined;
    if (from.isTest || COMPOSITION_ROOT.test(from.path)) return undefined;
    if (isJudgedElsewhere(imported, from, repository)) return undefined;
    const bodyModule = moduleOf(path, repository.modules);
    const isAtHome =
      bodyModule !== undefined && bodyModule === moduleOf(from.path, repository.modules);
    const advice = isAtHome
      ? 'Remove this import: the body has a door of its own under "exports", and nothing in its module leads to it.'
      : "Import the port from the door of its module and ask for the body with context.bodyOf.";
    return `${path} is a body, which only app/src/main.*.ts chooses. ${advice}`;
  }),
};

function judgeModuleDoor(
  imported: ResolvedImport,
  from: SourceFile,
  repository: Repository,
): string | undefined {
  const { target } = imported;
  if (target.kind !== "ours" || target.way !== "path") return undefined;
  if (isJudgedElsewhere(imported, from, repository)) return undefined;
  const { modules, workspace } = repository;
  const { packages } = workspace;
  const ownPackage = packageOf(from.path, packages);
  if (ownPackage !== packageOf(target.path, packages)) return undefined;
  const reachedModule = moduleOf(target.path, modules);
  if (reachedModule === undefined) {
    // "../*/state.ts" stands in no module and still reaches into all of them.
    const start = target.path.replace(/\/[^/]*[*?{[(].*$/, "");
    if (!modules.some(({ folder }) => isInside(folder, start))) return undefined;
    return "it can reach into every module below, past their doors. Import the door of each one you need.";
  }
  const path = reachedPath(imported) ?? target.path;
  const door = `${reachedModule.folder}/index.ts`;
  if (reachedModule === moduleOf(from.path, modules) || path === door) return undefined;
  const advice =
    from.isTest && isTestPath(path)
      ? // Through the module's own door the kit would ship.
        'Give a kit a door of its own, named "kit", under "exports" in ' +
        `${ownPackage?.folder ?? "."}/package.json, and import it by that name.`
      : `Import its door, ${door}, and export there what others may use.`;
  return `this is the inside of ${reachedModule.id}. ${advice}`;
}

/** One mistake, one line: what a layer or a feature may not import at all needs no advice about the way in. */
function isJudgedElsewhere(
  imported: ResolvedImport,
  from: SourceFile,
  repository: Repository,
): boolean {
  return (
    judgeDirection(imported, from, repository) !== undefined ||
    isBetweenFeatures(imported, from, repository)
  );
}

/** Judged by the folder alone, so a style file, a pattern and a feature without a manifest count too. */
function isBetweenFeatures(
  { target }: ResolvedImport,
  { path, layer }: SourceFile,
  { config, modules }: Repository,
): boolean {
  if (target.kind !== "ours" || layer?.name !== "feature") return false;
  const ownModule = moduleOf(path, modules);
  return (
    ownModule !== undefined &&
    layerOf(target.path, config) === layer &&
    !isInside(target.path, ownModule.folder)
  );
}

/** A door `./<module>/<name>` of the platform package leads to a body, unless there is test code behind it: a kit. */
function isBody(path: string, { config, workspace }: Repository): boolean {
  const platform = workspace.packages.filter(
    ({ folder }) => layerOf(folder, config)?.name === "platform",
  );
  return !isTestPath(path) && filesBehindDoors(platform, (door) => door.includes("/")).has(path);
}
