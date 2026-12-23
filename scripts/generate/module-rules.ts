// The rules the module plan keeps as a whole, so that nobody finds out in wave 5 that two modules cannot be built. They
// hold for the code too: module-list.ts refuses a manifest with a need or an event that its line in the plan lacks,
// except core.contracts, which every layer may use.
import { EVENTS } from "@app/core/contracts";
import type { Layer } from "../structure/config.ts";
import { findCycles } from "../structure/import-graph.ts";
import type { ModuleRow } from "./module-row.ts";
import { readListener, WAVE_MARK } from "./planned-listener.ts";

/** Modules below the shell that no other module uses, on purpose. */
const USED_BY_NOBODY: ReadonlySet<string> = new Set([
  "platform.ads", // an empty slot: no ad code is in the build (decision D9)
  "platform.analytics", // it counts by itself; if it were needed, a build without it would not work
]);
/** In these layers a module may not use a neighbour: features are separate, and the server shares only the core. */
const WITHOUT_NEIGHBOURS: ReadonlySet<string> = new Set(["feature", "edge"]);
/** The event bus does not reach these layers. */
const WITHOUT_EVENTS: ReadonlySet<string> = new Set(["core", "edge"]);

/** What the rules look at. */
export interface PlanToCheck {
  readonly modules: readonly ModuleRow[];
  readonly layers: readonly Layer[];
  /** How many waves are finished: nothing waits for one of them any more. */
  readonly finishedWaves: number;
}

/** Returns one sentence per rule that the plan breaks: the module, what is wrong and what to do. */
export function findListProblems({
  modules,
  layers,
  finishedWaves,
}: PlanToCheck): readonly string[] {
  return [
    ...modules.flatMap((module) => findWrongNeeds(module, modules, layers)),
    ...findCycles(new Map(modules.map(({ id, needs }) => [id, new Set<string>(needs)]))).map(
      (cycle) =>
        `${[...cycle, cycle[0]].join(" → ")}: these modules need each other. Move what they share into one below them.`,
    ),
    ...findUnusedModules(modules),
    ...findSilentEvents(modules),
    ...modules.flatMap((module) => findWrongMarks(module, modules, finishedWaves)),
  ];
}

function findWrongNeeds(
  { id, layer, wave, needs }: ModuleRow,
  modules: readonly ModuleRow[],
  layers: readonly Layer[],
): readonly string[] {
  const mayUse = layers.find(({ name }) => name === layer)?.mayImport ?? [];
  const wayOut = WITHOUT_EVENTS.has(layer)
    ? "take what it gives as an argument, or move the shared part into core"
    : "send an event, or move the shared part down";
  return needs.flatMap((need) => {
    const needed = modules.find((module) => module.id === need);
    if (needed === undefined) {
      return [`${id} needs ${need}, which is not in the list: correct the name, or plan it too.`];
    }
    const isNeighbour = needed.layer === layer && !WITHOUT_NEIGHBOURS.has(layer);
    if (!isNeighbour && !mayUse.includes(needed.layer)) {
      return [`${id} needs ${need}, but ${layer} may not use ${needed.layer}: ${wayOut}.`];
    }
    if (needed.wave > wave) {
      return [
        `${id} (wave ${String(wave)}) needs ${need}, which is built later (wave ${String(needed.wave)}): change one wave.`,
      ];
    }
    return [];
  });
}

function findUnusedModules(modules: readonly ModuleRow[]): readonly string[] {
  const used = new Set<string>(modules.flatMap(({ needs }) => needs));
  return modules
    .filter(
      ({ id, layer }) =>
        ["core", "platform"].includes(layer) && !USED_BY_NOBODY.has(id) && !used.has(id),
    )
    .map(
      ({ id }) =>
        `${id} is used by nobody: name it in the needs of a module that uses it, or drop it.`,
    );
}

function findSilentEvents(modules: readonly ModuleRow[]): readonly string[] {
  const sent = new Set<string>(modules.flatMap(({ emits }) => emits));
  const heard = new Set<string>(
    modules.flatMap(({ hears }) => hears.map((listener) => readListener(listener).event)),
  );
  return Object.keys(EVENTS).flatMap((name) => [
    ...(sent.has(name)
      ? []
      : [`nobody sends ${name}: name it in the emits of a module, or drop the event.`]),
    ...(heard.has(name)
      ? []
      : [`nobody hears ${name}: name it in the hears of a module, or drop the event.`]),
  ]);
}

/**
 * A wave mark excuses a listener that is not written yet, so each line has to say the truth: the wave of the first
 * sender as long as that wave is still to come, and no mark otherwise. A mark that stayed would hide a listener that
 * somebody forgot; a missing one would ask for a listener that nobody calls.
 */
function findWrongMarks(
  { id, wave, hears }: ModuleRow,
  modules: readonly ModuleRow[],
  finishedWaves: number,
): readonly string[] {
  return hears.flatMap((listener) => {
    const { event } = readListener(listener);
    const senders = modules.filter(({ emits }) => emits.includes(event));
    if (senders.length === 0) return []; // findSilentEvents reports it
    const firstSent = Math.min(...senders.map((sender) => sender.wave));
    const isStillToCome = firstSent > Math.max(wave, finishedWaves);
    const truth = isStillToCome ? `${event}${WAVE_MARK}${String(firstSent)}` : event;
    if (listener === truth) return [];
    return [
      `${id} hears "${listener}": write "${truth}" in its line. The module is of wave ${String(wave)}, ${event} is ` +
        `first sent in wave ${String(firstSent)}, and FINISHED_WAVES is ${String(finishedWaves)}.`,
    ];
  });
}
