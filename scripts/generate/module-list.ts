// Makes the one list of modules: a built module speaks for itself through its manifest, a planned one through its line in
// docs/architecture/modules.mjs. For a built module both exist, and they may not contradict each other.
import { tierOf } from "@app/core/entitlements";
import type { BuiltModule } from "./built-modules.ts";
import { rowOf } from "./manifest-row.ts";
import { NEVER_OFF, TIER_NAMES, type ListedModule, type ModuleRow } from "./module-row.ts";
import { readListener } from "./planned-listener.ts";

/** Where the module plan is, seen from the root. */
export const MODULE_PLAN = "docs/architecture/modules.mjs";
/** A module is built piece by piece, so until its wave is finished its manifest may have less in these fields. */
const GROWING_FIELDS = ["needs", "emits", "hears"] as const;
/** What a module has in these fields, by name: an event without the mark that its line may give it. */
type GrowingNames = Readonly<Record<(typeof GROWING_FIELDS)[number], readonly string[]>>;
/** Every module uses it for its manifest, so naming it in `needs` says nothing: the plan and the code may name it or not. */
const NEED_OF_ALL = "core.contracts";
/** Every feature uses it too, because its manifest satisfies `Feature`. */
const NEED_OF_FEATURES = "shell.layers";

/** What the list is made from. */
export interface ListSources {
  readonly plan: readonly ModuleRow[];
  readonly built: readonly BuiltModule[];
  /** How many waves are finished. Their modules have all that the plan names, but for listeners with a later mark. */
  readonly finishedWaves: number;
}

/** The list, or what keeps it from being made: one sentence per problem. */
export interface ModuleList {
  readonly modules: readonly ListedModule[];
  readonly problems: readonly string[];
}

/**
 * Joins the plan and the built modules, in the order of the plan.
 *
 * @remarks
 * `slot` is the one field that is not compared: the plan says it in words, the manifest names the slots.
 */
export function joinLists({ plan, built, finishedWaves }: ListSources): ModuleList {
  const builtIds = built.map(({ manifest }) => manifest.id);
  const problems = [
    ...findRepeated(plan.map(({ id }) => id)).map(
      (id) => `${id} stands twice in ${MODULE_PLAN}: remove one line.`,
    ),
    ...findRepeated(builtIds).map(
      (id) => `${id} is built in two folders: rename one, with its id, or remove it.`,
    ),
    ...built.flatMap((module) => compareWithPlan(module, plan, finishedWaves)),
    ...findUnbuilt(plan, builtIds, finishedWaves),
    ...plan.flatMap((planned) => checkTier(planned)),
  ];
  const modules = plan.map((planned) => {
    const module = built.find(({ manifest }) => manifest.id === planned.id);
    return module === undefined ? planned : describeBuilt(module, planned);
  });
  return { modules, problems };
}

/**
 * Finds a misspelt id in the Free/Pro table: `tierOf` answers "free" for the module that was meant.
 *
 * @param idsWithTier - The ids that have a row in `core.entitlements`.
 */
export function findUnknownTiers(
  plan: readonly ModuleRow[],
  idsWithTier: readonly string[],
): readonly string[] {
  return idsWithTier
    .filter((id) => !plan.some((planned) => planned.id === id))
    .map(
      (id) =>
        `core.entitlements has a row for ${id}, which is not in ${MODULE_PLAN}: correct its name or remove it.`,
    );
}

/** The documents show the finished module and say what of it is still to come, as they do for a planned one. */
function describeBuilt({ folder, manifest }: BuiltModule, planned: ModuleRow): ListedModule {
  const { needs, emits, hears } = planned;
  const row = rowOf(manifest);
  const approved = listNames(planned);
  const inCode = listNames(row);
  const toCome = GROWING_FIELDS.flatMap((field) =>
    findMissing(row, approved[field], inCode[field]),
  );
  // An event that a module both sends and hears is named once: `shell.recorder` does so with `session.ended`.
  return { ...row, needs, emits, hears, folder, toCome: [...new Set(toCome)] };
}

function compareWithPlan(
  { folder, manifest }: BuiltModule,
  plan: readonly ModuleRow[],
  finishedWaves: number,
): readonly string[] {
  const row = rowOf(manifest);
  const planned = plan.find(({ id }) => id === row.id);
  if (planned === undefined) {
    return [
      `${row.id} (${folder}) is not in ${MODULE_PLAN}: correct its name, or add its line there once the module is ` +
        "approved (docs/DECISIONS.md).",
    ];
  }
  return [...compareFixedFields(row, planned), ...compareNames(row, planned, finishedWaves)].map(
    (difference) => contradict(row, difference),
  );
}

/** Compares the fields that say the same from the first day of a module. */
function compareFixedFields(row: ModuleRow, planned: ModuleRow): readonly string[] {
  const approved = fixedFields(planned);
  return Object.entries(fixedFields(row))
    .filter(([field, value]) => value !== approved[field])
    .map(([field, value]) => `${field} is ${value} in the code and ${String(approved[field])}`);
}

/** Returns the fields that {@link compareFixedFields} compares, under the name each has in the code. */
function fixedFields({ what, wave, off }: ModuleRow): Readonly<Record<string, string>> {
  return {
    what: JSON.stringify(what),
    wave: String(wave),
    switchedOff: off === NEVER_OFF ? '"never"' : JSON.stringify(off),
  };
}

/** Compares the fields that grow: the code never has more than its line, and nothing that is due is missing. */
function compareNames(
  row: ModuleRow,
  planned: ModuleRow,
  finishedWaves: number,
): readonly string[] {
  const inCode = listNames(row);
  const approved = listNames(planned);
  const due = listNames(leaveOutLater(planned, finishedWaves));
  const isFinished = planned.wave <= finishedWaves;
  return GROWING_FIELDS.flatMap((field) => [
    ...findMissing(row, inCode[field], approved[field]).map(
      (name) => `${field} has ${name} in the code, but not`,
    ),
    ...(isFinished ? findMissing(row, due[field], inCode[field]) : []).map(
      (name) =>
        `${field} lacks ${name} in the code, although wave ${String(planned.wave)} is finished and it stands`,
    ),
  ]);
}

function listNames({ needs, emits, hears }: ModuleRow): GrowingNames {
  return { needs, emits, hears: hears.map((listener) => readListener(listener).event) };
}

/** Returns the line without the listeners whose mark names a wave that is not finished: nobody sends to them yet. */
function leaveOutLater(planned: ModuleRow, finishedWaves: number): ModuleRow {
  const hears = planned.hears.filter((listener) => {
    const { fromWave } = readListener(listener);
    return fromWave === undefined || fromWave <= finishedWaves;
  });
  return { ...planned, hears };
}

/** Without this a finished wave could lack whole modules: the comparison above looks only at those that have a folder. */
function findUnbuilt(
  plan: readonly ModuleRow[],
  builtIds: readonly string[],
  finishedWaves: number,
): readonly string[] {
  return plan
    .filter(({ id, wave }) => wave <= finishedWaves && !builtIds.includes(id))
    .map(
      ({ id, wave }) =>
        `${id} is not built, although wave ${String(wave)} is finished: build it, or correct its wave or ` +
        `FINISHED_WAVES in ${MODULE_PLAN}.`,
    );
}

/** Looks at planned modules too: `core.entitlements` can have a row for a module before the module is built. */
function checkTier(planned: ModuleRow): readonly string[] {
  const { id, tier } = planned;
  if (!(tier in TIER_NAMES)) {
    return [
      `${id}: ${MODULE_PLAN} has no tier called "${tier}": write one of ${Object.keys(TIER_NAMES).join(", ")}.`,
    ];
  }
  const inCode = tierOf(id);
  if (inCode === (tier === "none" ? "free" : tier)) return [];
  return [
    contradict(planned, `the tier in core.entitlements is ${inCode} in the code and ${tier}`),
  ];
}

function contradict({ id }: ModuleRow, difference: string): string {
  return (
    `${id}: ${difference} in ${MODULE_PLAN}. Correct the one that is wrong; a change of the plan is a decision ` +
    "(docs/DECISIONS.md)."
  );
}

/** Returns the names that the others lack. What every module of the layer needs is never missing. */
function findMissing(
  { layer }: ModuleRow,
  names: readonly string[],
  others: readonly string[],
): readonly string[] {
  const optional = layer === "feature" ? [NEED_OF_ALL, NEED_OF_FEATURES] : [NEED_OF_ALL];
  return names.filter((name) => !optional.includes(name) && !others.includes(name));
}

function findRepeated(ids: readonly string[]): readonly string[] {
  return [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
}
