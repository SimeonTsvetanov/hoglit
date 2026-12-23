// The rules about the card of a module, its README.md: it has the form of every card, and it names what the code has.
import { isInside } from "../structure/paths.ts";
import type { Module } from "../structure/modules.ts";
import { parseSource, type Repository } from "../structure/repository.ts";
import { describeFile, type Finding } from "../structure/rule.ts";
import { describePlace, type Documentation, type DocsRule } from "./documentation.ts";
import { listExports } from "./exports.ts";

const DOOR = "Its door";
const EVENTS = "Hears and sends";
/** The headings of every card, in their order (docs/PLAN.md §7.2). */
export const CARD_HEADINGS: readonly string[] = [
  "What it is for",
  DOOR,
  EVENTS,
  "Data it owns",
  "Switches",
  "How to extend it",
  "How to remove it",
];
/** The most lines a card may have. */
const CARD_LINES = 40;

/** One part of a card. */
interface Section {
  readonly heading: string;
  /** The position of the heading in the text of the card. */
  readonly index: number;
  readonly body: string;
}

/** A card that is there, with the module it is about. */
interface Card {
  readonly module: Module;
  readonly path: string;
  readonly text: string;
  readonly sections: readonly Section[];
}

/** Every module has a card, short and in the same form as all others. */
export const cardForm: DocsRule = {
  name: "module cards",
  find: (documentation) => [
    ...documentation.repository.modules
      .map(({ folder }) => cardPathOf(folder))
      .filter((path) => !documentation.paths.has(path))
      .map((path) =>
        describeFile(
          path,
          "is missing. Write the card of the module: its id as the title, then the seven headings of docs/PLAN.md §7.2.",
        ),
      ),
    ...readCards(documentation).flatMap((card) => [
      ...judgeTitle(card),
      ...judgeLength(card),
      ...judgeHeadings(card),
      ...findEmptySections(card),
    ]),
  ],
};

/**
 * A card names every value that the doors of its module export, and every event of its manifest.
 *
 * @remarks
 * Types are free: some are exported only because the compiler asks for them. The other way round nothing is judged: a
 * card may well name a method, or an event that another module sends.
 */
export const cardFacts: DocsRule = {
  name: "cards name doors and events",
  find: (documentation) =>
    readCards(documentation).flatMap((card) => [
      ...judgeNames(card, DOOR, listExportedValues(card.module, documentation.repository)),
      ...judgeNames(card, EVENTS, card.module.events),
    ]),
};

function cardPathOf(folder: string): string {
  return `${folder}/README.md`;
}

function readCards({ repository, prose }: Documentation): readonly Card[] {
  return repository.modules.flatMap((module) => {
    const path = cardPathOf(module.folder);
    const text = repository.texts.get(path);
    if (text === undefined) return []; // because "module cards" reports the missing card
    // In the prose a "## " inside a block of code is gone, and every position is the same as in the text.
    const headings = [...(prose.get(path) ?? "").matchAll(/^## (.+)$/gm)];
    const sections = headings.map(({ 0: line, 1: heading = "", index }, position) => ({
      heading,
      index,
      body: text.slice(index + line.length, headings[position + 1]?.index),
    }));
    return [{ module, path, text, sections }];
  });
}

function judgeTitle({ module: { id }, path, text }: Card): readonly Finding[] {
  if (text.startsWith(`# ${id}\n`)) return [];
  return [
    describePlace({
      path,
      text,
      index: 0,
      problem: `does not begin with the name of its module. Write "# ${id}" there.`,
    }),
  ];
}

function judgeLength({ path, text }: Card): readonly Finding[] {
  const count = text.trimEnd().split("\n").length;
  if (count <= CARD_LINES) return [];
  return [
    describeFile(
      path,
      `has ${String(count)} lines, at most ${String(CARD_LINES)} are allowed. Move the details to the code they are ` +
        "about, as comments.",
    ),
  ];
}

/** Reports the first heading that is not the one of its place: every later one is then shifted too. */
function judgeHeadings({ path, text, sections }: Card): readonly Finding[] {
  const advice = "Write the seven headings of docs/PLAN.md §7.2, in their order.";
  for (const [place, due] of CARD_HEADINGS.entries()) {
    const found = sections[place];
    if (found === undefined) return [describeFile(path, `ends before "## ${due}". ${advice}`)];
    if (found.heading !== due) {
      const problem = `"## ${found.heading}" stands where "## ${due}" belongs. ${advice}`;
      return [describePlace({ path, text, index: found.index, problem })];
    }
  }
  const extra = sections[CARD_HEADINGS.length];
  if (extra === undefined) return [];
  const problem = `"## ${extra.heading}" is one heading too many. Put its text under one of the seven, or into the code.`;
  return [describePlace({ path, text, index: extra.index, problem })];
}

/** A sentence has letters. What a reader does not see, and a heading below the seven, do not count. */
function findEmptySections({ path, text, sections }: Card): readonly Finding[] {
  return sections
    .filter(({ body }) => !/\p{L}/u.test(body.replace(/<!--.*?-->|^#+ .*?$/gms, "")))
    .map(({ heading, index }) =>
      describePlace({
        path,
        text,
        index,
        problem: `says nothing under "## ${heading}". Write one sentence, also when the answer is "None", with the reason.`,
      }),
    );
}

/** Returns the values that others can import from a module: through its `index.ts`, its bodies and its kit. */
function listExportedValues(
  { folder }: Module,
  { workspace, texts }: Repository,
): readonly string[] {
  const doors = workspace.packages
    .flatMap(({ doors: named }) => [...named.values()])
    .filter((path) => isInside(path, folder));
  return [...new Set([`${folder}/index.ts`, ...doors])]
    .flatMap((path) => listExports(parseSource(path, texts.get(path) ?? "")))
    .filter(({ isType }) => !isType)
    .map(({ name }) => name);
}

function judgeNames(
  { path, text, sections }: Card,
  heading: string,
  names: readonly string[],
): readonly Finding[] {
  const section = sections.find((candidate) => candidate.heading === heading);
  if (section === undefined) return []; // because "module cards" reports the missing heading
  // `findRecord(database, reader)` names findRecord too, and so does a sentence that ends with it. `note.changed` is one.
  const named = new Set(section.body.match(/\w+(?:\.\w+)*/g));
  const missing = names.filter((name) => !named.has(name));
  return missing.map((name) =>
    describePlace({
      path,
      text,
      index: section.index,
      problem: `does not name ${name} under "## ${heading}", but the code has it. Write what it is for.`,
    }),
  );
}
