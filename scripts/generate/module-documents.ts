// The documents about modules: docs/MODULES.md, docs/EVENTS.md, and the two overviews inside docs/ARCHITECTURE.md.
import { EVENTS } from "@app/core/contracts";
import { NOTHING, renderList, renderRow, renderTable } from "../shared/markdown.ts";
import {
  NEVER_OFF,
  TIER_NAMES,
  type LayerRow,
  type ListedModule,
  type WaveRow,
} from "./module-row.ts";
import { introduce } from "./parts.ts";
import { readListener } from "./planned-listener.ts";

/** One column of the module tables. */
interface Column {
  readonly heading: string;
  readonly cell: (module: ListedModule) => string;
}

const COLUMNS: readonly Column[] = [
  { heading: "Module", cell: ({ id }) => `\`${id}\`` },
  {
    heading: "State",
    cell: ({ folder }) => (folder === undefined ? "planned" : `[built](../${folder}/)`),
  },
  { heading: "What it does", cell: ({ what }) => what },
  { heading: "Uses", cell: ({ needs }) => renderList(needs) },
  { heading: "Sends", cell: ({ emits }) => renderList(emits) },
  { heading: "Hears", cell: ({ hears }) => renderList(hears) },
  { heading: "Still to come", cell: ({ toCome = [] }) => renderList(toCome) },
  // Only a feature is sold: an engine or a rule is never offered to the reader by itself.
  {
    heading: "Tier",
    cell: ({ layer, tier }) => (layer === "feature" ? TIER_NAMES[tier] : NOTHING),
  },
  { heading: "Appears in", cell: ({ slot }) => (slot === "" ? NOTHING : slot) },
  { heading: "Switched off", cell: ({ off }) => (off === NEVER_OFF ? NOTHING : off) },
  { heading: "Wave", cell: ({ wave }) => String(wave) },
];

/** Returns `docs/MODULES.md`: every module, one table per layer. */
export function renderModules(
  modules: readonly ListedModule[],
  layers: readonly LayerRow[],
): string {
  const builtCount = modules.filter(({ folder }) => folder !== undefined).length;
  const introduction = introduce(
    "MODULES — every module",
    "A built module has a folder with a manifest, `module.ts`, which describes it; its tier is in `core.entitlements`. A " +
      "planned one is described by its line in [`architecture/modules.mjs`](architecture/modules.mjs). The wave says " +
      "when a module is finished. Until then a built one may still lack a part of what it uses, sends or hears: “Still " +
      "to come” names it. An event that is heard “from wave 3” has no sender before that wave.",
  );
  const sections = layers.map(({ id, name, path, rule }) =>
    [
      `## ${name} — \`${path}\``,
      rule,
      renderLayer(modules.filter(({ layer }) => layer === id)),
    ].join("\n\n"),
  );
  return `${[
    introduction,
    `**${String(modules.length)} modules: ${String(builtCount)} built, ${String(modules.length - builtCount)} planned.** ` +
      "“Switched off” is what the reader then notices. A column in which a whole layer has nothing to say is left out. " +
      "The same list as a map to click through: [`architecture/mind-map.html`](architecture/mind-map.html).",
    ...sections,
  ].join("\n\n")}\n`;
}

function renderLayer(modules: readonly ListedModule[]): string {
  const columns = COLUMNS.filter(({ cell }) => modules.some((module) => cell(module) !== NOTHING));
  return renderTable(
    columns.map(({ heading }) => heading),
    modules.map((module) => renderRow(columns.map(({ cell }) => cell(module)))),
  );
}

/** Returns `docs/EVENTS.md`: every event with the modules at both ends. */
export function renderEvents(modules: readonly ListedModule[]): string {
  const introduction = introduce(
    "EVENTS — what modules tell each other",
    "From the event map, [`events.ts`](../packages/core/src/contracts/events.ts), which also says what each event " +
      "carries, and from the module list, [`MODULES.md`](MODULES.md), which says what is not built yet.",
  );
  const rows = Object.entries(EVENTS).map(([name, { meaning }]) => {
    const isThis = (event: string): boolean => event === name;
    const senders = modules.filter(({ emits }) => emits.some(isThis));
    const listeners = modules.filter(({ hears }) =>
      hears.some((listener) => isThis(readListener(listener).event)),
    );
    return renderRow([`\`${name}\``, meaning, listIds(senders), listIds(listeners)]);
  });
  const table = renderTable(["Event", "Meaning", "Sent by", "Heard by"], rows);
  return `${introduction}\n\n${table}\n`;
}

/** Returns the picture of all modules at the top of `docs/ARCHITECTURE.md`. */
export function renderPicture(
  modules: readonly ListedModule[],
  layers: readonly LayerRow[],
): string {
  const branches = layers.flatMap(({ id, name }) => [
    `    ${name}`,
    ...modules.filter(({ layer }) => layer === id).map((module) => `      ${module.name}`),
  ]);
  return ["```mermaid", "mindmap", "  root((Reader app))", ...branches, "```"].join("\n");
}

/** Returns the table of the build waves in `docs/ARCHITECTURE.md`. */
export function renderWaves(modules: readonly ListedModule[], waves: readonly WaveRow[]): string {
  const rows = waves.map(({ n, name, goal }) =>
    renderRow([
      `**${String(n)} · ${name}**`,
      goal,
      listIds(modules.filter(({ wave }) => wave === n)),
    ]),
  );
  return renderTable(["Wave", "Goal", "New modules"], rows);
}

function listIds(modules: readonly ListedModule[]): string {
  return renderList(modules.map(({ id }) => id));
}
