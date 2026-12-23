// Writes the card of a new module, README.md, with the seven headings of docs/PLAN.md §7.2. What follows from the
// module plan and the layer is written out; what only the author knows is a TODO.
import { moduleFolder, splitModuleId } from "../shared/module-folders.ts";
import { firstSwitchOf, type LayerRules } from "./module-layers.ts";
import { manifestName } from "./module-manifest.ts";
import type { PlannedModule } from "./module-plan.ts";
import { fillTemplate } from "./template.ts";
import { wrap } from "./wrap.ts";

/** What each tier is called in a card. The module plan writes `none` for a module that the reader never meets. */
const TIER_SENTENCES: Readonly<Record<string, string>> = {
  free: "Free. ",
  mixed: "Free, with a Pro part: its row in `core.entitlements`. ",
  pro: "Pro: its row in `core.entitlements`. ",
};

/** Returns the text of the card. */
export function writeCard(planned: PlannedModule, rules: LayerRules): string {
  const { id, what } = planned;
  return fillTemplate("module/README.md", {
    id,
    exportName: manifestName(id),
    todo: `TODO(${id}):`,
    what: wrap(endSentence(what)),
    door: describeDoor(planned, rules),
    events: wrap(describeEvents(planned, rules)),
    switches: wrap(describeSwitches(planned, rules)),
    removal: wrap(describeRemoval(planned, rules)),
  });
}

function describeDoor({ id }: PlannedModule, rules: LayerRules): string {
  const { name } = splitModuleId(id);
  return rules.package === undefined
    ? `\`${moduleFolder(id)}/index.ts\`.`
    : `\`${rules.package.name}/${name}\`, which is \`index.ts\`.`;
}

function describeEvents({ id, emits, hears }: PlannedModule, { fieldGroups }: LayerRules): string {
  if (!fieldGroups.includes("events")) return "Nothing: the event bus does not reach this layer.";
  const planned = [
    ...(emits.length > 0 ? [`sends ${codeList(emits)}`] : []),
    ...(hears.length > 0 ? [`hears ${codeList(hears)}`] : []),
  ];
  if (planned.length === 0) return "Nothing.";
  return `Nothing yet. TODO(${id}): the module plan says that this module ${planned.join(" and ")}.`;
}

function describeSwitches({ id, off, tier }: PlannedModule, rules: LayerRules): string {
  if (!rules.fieldGroups.includes("switchedOff")) {
    return "None: a rule of the core is always there.";
  }
  const cost = TIER_SENTENCES[tier] ?? "";
  if (off === undefined) {
    return `${cost}Switch: none, the module plan says that it cannot be switched off.`;
  }
  return (
    `${cost}Switch: ${firstSwitchOf(rules)} (TODO(${id}): choose, as in \`module.ts\`). ` +
    `When it is off, the reader notices: ${endSentence(off)}`
  );
}

function describeRemoval({ id }: PlannedModule, rules: LayerRules): string {
  const { name } = splitModuleId(id);
  const { package: ownPackage, isInModuleList, testFolder } = rules;
  const places = [
    "this folder",
    ...(testFolder === undefined ? [] : [`the folder \`${testFolder}/${name}\``]),
    ...(ownPackage === undefined
      ? []
      : [`its door \`./${name}\` in \`${ownPackage.folder}/package.json\``]),
    ...(isInModuleList ? ["its two lines in `app/src/modules.ts`"] : []),
  ];
  return (
    `Delete ${new Intl.ListFormat("en-GB").format(places)}. What else goes, and what stays: ` +
    '`docs/STACK.md`, "The removal test".'
  );
}

/** Puts each event in backticks, but not the wave mark that may stand behind it: it is no part of the name. */
function codeList(events: readonly string[]): string {
  return events.map((event) => event.replace(/^\S+/, "`$&`")).join(", ");
}

function endSentence(text: string): string {
  return text.endsWith(".") ? text : `${text}.`;
}
