// A made-up repository for the tests of the documentation check: a plan and a wave with one task each, a few
// decisions, and one module that is documented as it should be. A test changes one file and reads what the whole check says.
import { runRules } from "../../structure/report.ts";
import { readRepository } from "../../structure/repository.ts";
import { changeSettings } from "../../structure/test/made-up-repository.ts";
import { readDocumentation } from "../documentation.ts";
import { RULES } from "../rules.ts";

/** Where the made-up module lies. */
export const NOTES = "packages/core/src/notes";

/** The card of the made-up module, right in every point. */
export const CARD = `# core.notes

## What it is for
Notes.

## Its door
- \`countNotes(notes)\`: how many there are. \`coreNotes\`: the manifest.

## Hears and sends
It sends \`note.changed\`.

## Data it owns
None.

## Switches
None: it is a rule of the core.

## How to extend it
See \`count.ts\`.

## How to remove it
Delete the folder.
`;

/** The files of the made-up repository: path from the root → text. */
export const FILES: Readonly<Record<string, string>> = {
  "structure.config.json": changeSettings({}),
  "docs/PLAN.md": `# Plan

## 1. The first part
### 1.1 The rule
## 2. Tasks
### T-01 · Notes
- Goal: notes
- Files: \`docs/TOUR.md\`, \`${NOTES}/ui/*\`, \`${NOTES}/{port,body}.ts\`,
  \`${NOTES}/steps/later.ts\`, the page \`/privacy\`
- Depends on: —
`,
  "docs/WAVE-1.md": `# Wave 1

## 3. Tasks
### W1-01 · Sentences
- Goal: sentences
- Files: \`${NOTES}/sentence.ts\`, \`${NOTES}/marks/*\`
- Depends on: T-01
`,
  "docs/DECISIONS.md": `# Decisions

- 2026-12-01 · **A1** Notes exist, **A1a** in a list. · Asked for.
- 2026-12-02 · W1-01, sentences. They end with a mark. · Asked for.
- 2026-12-02 · T-01, notes. (1) They are kept in \`gone.ts\` (PLAN §9). · Follows A1.
`,
  "docs/GLOSSARY.md":
    "# Glossary\n\n`core.notes` keeps notes; `note.changed` says that one changed.\n",
  "packages/core/package.json": `{ "name": "@app/core", "exports": { "./notes": "./src/notes/index.ts" } }`,
  [`${NOTES}/README.md`]: CARD,
  [`${NOTES}/count.ts`]: `/** Counts notes. */
export function countNotes(notes: readonly string[]): number {
  return notes.length;
}
`,
  [`${NOTES}/index.ts`]: `export { countNotes } from "./count.ts";
export { coreNotes } from "./module.ts";
`,
  [`${NOTES}/module.ts`]: `/** Describes \`core.notes\`. */
export const coreNotes = defineModule({ id: "core.notes", needs: [], emits: ["note.changed"] });
`,
};

/**
 * Returns what the whole check has against the made-up repository, one line for each finding.
 *
 * @param changes - Path from the root → another text. `undefined` takes the file away.
 */
export function findFailures(
  changes: Readonly<Record<string, string | undefined>>,
): readonly string[] {
  const texts = new Map(
    Object.entries({ ...FILES, ...changes }).flatMap(([path, text]) =>
      text === undefined ? [] : [[path, text] as const],
    ),
  );
  const documentation = readDocumentation(readRepository(texts), [...texts.keys()]);
  return runRules({ command: "docs:check", subject: documentation, rules: RULES, fileCount: 0 })
    .text.split("\n")
    .filter((line) => line.startsWith("FAIL"));
}
