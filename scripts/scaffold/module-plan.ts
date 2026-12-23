// Reads the approved list of modules, docs/architecture/modules.mjs. What the list says about a module is not asked for
// again on the command line: a fact lives in one place.
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { ModuleId, Wave } from "@app/core/contracts";
import { ExpectedFailure } from "../shared/expected-failure.ts";
import { isListOfTexts, isObject } from "../shared/json.ts";
import { MODULE_FOLDERS, splitModuleId } from "../shared/module-folders.ts";
import type { RepositoryFiles } from "./draft.ts";
import { LAYER_RULES } from "./module-layers.ts";
import { checkName } from "./names.ts";

/** Where the list is, as the messages name it. */
export const MODULE_PLAN = "docs/architecture/modules.mjs";
/** How the list says that a module can never be switched off. */
const NEVER_OFF = "—";
const LAYERS = Object.keys(MODULE_FOLDERS);
const WAVES: readonly unknown[] = [1, 2, 3, 4, 5, 6, 7] satisfies readonly Wave[];

/** One line of the list. */
export interface PlannedModule {
  readonly id: ModuleId;
  readonly what: string;
  readonly wave: Wave;
  readonly needs: readonly string[];
  readonly emits: readonly string[];
  readonly hears: readonly string[];
  readonly tier: string;
  /** What the reader notices when the module is off; `undefined` when it cannot be switched off. */
  readonly off: string | undefined;
  /** Where the reader finds a feature, in words. */
  readonly slot: string;
}

/**
 * Returns every module of the list.
 *
 * @param root - The folder of the repository on this computer.
 * @throws {@link ExpectedFailure} when there is no list, it cannot be read, or a line has another form.
 */
export async function readModulePlan(
  root: string,
  files: RepositoryFiles,
): Promise<readonly PlannedModule[]> {
  files.read(MODULE_PLAN); // refuses a folder that is not the repository, with a sentence
  const list = await importPlan(pathToFileURL(join(root, MODULE_PLAN)).href);
  const lines = isObject(list) ? list["MODULES"] : undefined;
  if (!Array.isArray(lines)) {
    throw new ExpectedFailure(
      `${MODULE_PLAN} exports no list called MODULES: repair it; the last working version is in git`,
    );
  }
  return lines.map(readLine);
}

/** Loads the file. It is edited by hand, so a slip in it is answered with a sentence and not with a stack trace. */
async function importPlan(address: string): Promise<unknown> {
  try {
    return await import(address);
  } catch (cause) {
    const problem = cause instanceof Error ? cause.message : String(cause);
    throw new ExpectedFailure(
      `${MODULE_PLAN} cannot be read (${problem}): repair the line you added; the last working version is in git`,
      { cause },
    );
  }
}

/**
 * Returns the id of the module that a command was asked for.
 *
 * @param words - What stands after the command: `feature.notes`.
 * @throws {@link ExpectedFailure} when it is not one id, or its name cannot be a folder.
 */
export function readModuleId(words: readonly string[]): ModuleId {
  const [id, ...more] = words;
  if (id === undefined || more.length > 0) {
    throw new ExpectedFailure(
      "Name one module, like `pnpm new:module feature.notes`. There are no flags: the rest is read from " +
        `${MODULE_PLAN}. The layers are ${LAYERS.join(", ")}.`,
    );
  }
  if (!isModuleId(id)) {
    throw new ExpectedFailure(
      `"${id}" does not begin with a layer: write the layer, a dot and the name, like \`pnpm new:module ` +
        `feature.notes\`. The layers are ${LAYERS.join(", ")}.`,
    );
  }
  checkName(splitModuleId(id).name);
  return id;
}

/** Says whether a text begins with a layer and a dot. */
function isModuleId(text: string): text is ModuleId {
  return LAYERS.some((layer) => text.startsWith(`${layer}.`));
}

/**
 * Finds a module in the list.
 *
 * @throws {@link ExpectedFailure} when it is not there. The message holds a line to fill in.
 */
export function findPlanned(id: ModuleId, plan: readonly PlannedModule[]): PlannedModule {
  const planned = plan.find((module) => module.id === id);
  if (planned !== undefined) return planned;
  throw new ExpectedFailure(
    `${id} is not in ${MODULE_PLAN}, the approved list of modules. ${describeNeighbours(id, plan)}\n` +
      "A new module is a decision first (docs/DECISIONS.md). Then explain its name in docs/GLOSSARY.md and add its line " +
      `to MODULES. Off is what the reader notices without it, or "${NEVER_OFF}" when it cannot be switched off:\n` +
      `  ${writeEmptyLine(id)}\n` +
      "Then run this command again.",
  );
}

/** Writes the line to fill in, with every field that a module of the layer has. */
function writeEmptyLine(id: ModuleId): string {
  const { fieldGroups } = LAYER_RULES[splitModuleId(id).layer];
  const fields = [
    `wave: 1, tier: 'none', off: '${NEVER_OFF}'`,
    ...(fieldGroups.includes("events") ? ["emits: [], hears: []"] : []),
    ...(fieldGroups.includes("slots") ? ["slot: 'where the reader finds it'"] : []),
  ];
  return `m('${id}', 'What it does', ['core.contracts'], { ${fields.join(", ")} }),`;
}

/** A misspelt name is found quickest by looking at the right ones. */
function describeNeighbours(id: ModuleId, plan: readonly PlannedModule[]): string {
  const { layer } = splitModuleId(id);
  const names = plan.map((module) => module.id).filter((name) => name.startsWith(`${layer}.`));
  return names.length === 0 ? "The layer has none yet." : `The layer has ${names.join(", ")}.`;
}

function readLine(line: unknown): PlannedModule {
  if (!isObject(line)) throw misshapen("a line", "is not an object");
  const name = typeof line["id"] === "string" ? line["id"] : "a line without an id";
  const text = (field: string): string => {
    const value = line[field];
    if (typeof value !== "string") throw misshapen(name, `has no text for "${field}"`);
    return value;
  };
  const list = (field: string): readonly string[] => {
    const value = line[field];
    if (!isListOfTexts(value)) throw misshapen(name, `has no list of texts for "${field}"`);
    return value;
  };
  const id = text("id");
  if (!isModuleId(id)) throw misshapen(name, "does not begin with a layer and a dot");
  const { wave } = line;
  if (!isWave(wave)) throw misshapen(name, "has no wave from 1 to 7");
  const off = text("off");
  return {
    id,
    what: text("what"),
    wave,
    needs: list("needs"),
    emits: list("emits"),
    hears: list("hears"),
    tier: text("tier"),
    off: off === NEVER_OFF ? undefined : off,
    slot: text("slot"),
  };
}

function isWave(value: unknown): value is Wave {
  return WAVES.includes(value);
}

function misshapen(line: string, problem: string): ExpectedFailure {
  return new ExpectedFailure(
    `${MODULE_PLAN}: ${line} ${problem}. Write it with m(…), like the lines around it.`,
  );
}
