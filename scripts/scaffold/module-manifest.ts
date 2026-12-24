// Writes the manifest of a new module from its line in the module plan. A manifest says only what the code does today,
// and a draft does nothing yet. So the needs, the events and the slots of the plan stand in a TODO beside their field.
import type { ModuleId } from "@app/core/contracts";
import { WAVE_MARK } from "../generate/planned-listener.ts";
import { splitModuleId } from "../shared/module-folders.ts";
import { type FieldGroup, firstSwitchOf, rulesOf } from "./module-layers.ts";
import type { PlannedModule } from "./module-plan.ts";
import { toCamelCase } from "./names.ts";
import { fillTemplate } from "./template.ts";
import { wrap } from "./wrap.ts";

/** Every manifest is written with it, `defineModule`. */
const USED_BY_ALL = "core.contracts";

/** The key of the sentence that the website, the store and the help show for a module. */
export const PUBLIC_SENTENCE = "public.sentence";

/** Returns the name under which a module exports its manifest: `feature.notes` → `featureNotes`. */
export function manifestName(id: ModuleId): string {
  return toCamelCase(id);
}

/** Returns the name under which `words.ts` exports the texts of a module: `feature.notes` → `notesWords`. */
export function wordsName(id: ModuleId): string {
  return `${toCamelCase(splitModuleId(id).name)}Words`;
}

/** Returns the text of `module.ts`. */
export function writeManifest(planned: PlannedModule): string {
  const { id, wave, what } = planned;
  const { layer } = splitModuleId(id);
  const { fieldGroups, form } = rulesOf(id);
  const imports = [
    ...(form === undefined ? [] : [`import type { ${form.type} } from "${form.address}";`]),
    ...(fieldGroups.includes("words") ? [`import { ${wordsName(id)} } from "./words.ts";`] : []),
  ];
  return fillTemplate("module/module.ts", {
    imports: imports.map((line) => `\n${line}`).join(""),
    form: form === undefined ? "" : ` satisfies ${form.type}`,
    contracts: layer === "core" ? "../contracts/index.ts" : "@app/core/contracts",
    id,
    exportName: manifestName(id),
    wave: String(wave),
    what: JSON.stringify(what),
    fields: [...writeNeeds(planned), ...writeLayerFields(planned)].join("\n"),
  });
}

/**
 * The code of a draft uses nothing but `core.contracts` and the form of its layer, so its manifest needs nothing else,
 * however much is built: the registry refuses to start a module whose need is not in `MODULES`, or is a port without a
 * body.
 */
function writeNeeds({ id, needs }: PlannedModule): readonly string[] {
  const { form } = rulesOf(id);
  const used: readonly ModuleId[] = [USED_BY_ALL, ...(form === undefined ? [] : [form.from])];
  const later = needs.filter((need) => !used.some((id) => id === need));
  return [
    ...noteIf(
      later,
      id,
      (names) => `the module plan names ${names}. Add each together with the code that uses it.`,
    ),
    `needs: ${JSON.stringify(used)},`,
  ];
}

function writeLayerFields(planned: PlannedModule): readonly string[] {
  const { fieldGroups } = rulesOf(planned.id);
  return fieldGroups.flatMap((group) => FIELD_WRITERS[group](planned));
}

/** How each group of fields is written. The compiler asks for a new row when a layer gets a new group. */
const FIELD_WRITERS: Readonly<Record<FieldGroup, (planned: PlannedModule) => readonly string[]>> = {
  switchedOff: ({ id, off }) => {
    if (off === undefined) return ['switchedOff: "never",'];
    const firstSwitch = firstSwitchOf(rulesOf(id));
    return [
      note(
        id,
        "the module plan names no switch. Choose from docs/ARCHITECTURE.md §3; Pro is a row in core.entitlements.",
      ),
      `switchedOff: { by: ["${firstSwitch}"], readerNotices: ${JSON.stringify(off)} },`,
    ];
  },
  events: ({ id, emits, hears }) => [
    ...noteIf(
      emits,
      id,
      (names) => `the module plan names ${names}. Add each together with the code that sends it.`,
    ),
    "emits: [],",
    ...noteIf(
      hears,
      id,
      (names) =>
        `the module plan names ${names}. Add each together with its listener${describeWait(hears)}.`,
    ),
    "hears: {},",
  ],
  slots: ({ id, slot }) => [
    note(
      id,
      `the module plan ${slot === "" ? "names no place" : `puts it here: ${slot}`}. ` +
        "Name the slots, and its section in Settings if it has one.",
    ),
    "slots: {},",
  ],
  opens: ({ id }) => [
    note(
      id,
      'say here which files are its own, and load its opener: docs/EXTENDING.md, "A book format".',
    ),
  ],
  words: ({ id }) => [`words: ${wordsName(id)},`],
  noPublicWords: ({ id }) => [
    note(
      id,
      "an engine that readers know by name, such as a sound format, has a public page and names its words here.",
    ),
    'publicWords: "none",',
  ],
  publicWords: ({ id }) => [
    note(
      id,
      "write the sentence in words/en.json and words/bg.json, and the questions readers ask.",
    ),
    `publicWords: { sentence: "${PUBLIC_SENTENCE}", questions: [] },`,
  ],
};

/** A listener that its sender does not call yet is no open point of the module, so its TODO says when it is due. */
function describeWait(hears: readonly string[]): string {
  if (!hears.some((listener) => listener.includes(WAVE_MARK))) return "";
  return '; one "from wave N" may wait for that wave (docs/STACK.md, "The generator")';
}

function note(id: ModuleId, sentence: string): string {
  return wrap(`TODO(${id}): ${sentence}`, "  // ");
}

function noteIf(
  names: readonly string[],
  id: ModuleId,
  describe: (names: string) => string,
): readonly string[] {
  return names.length === 0 ? [] : [note(id, describe(names.join(", ")))];
}
