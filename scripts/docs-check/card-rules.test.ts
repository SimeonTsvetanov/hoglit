import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CARD_HEADINGS } from "./card-rules.ts";
import { CARD, FILES, findFailures, NOTES } from "./test/made-up-documentation.ts";

const PATH = `${NOTES}/README.md`;

/** Returns what the check says about a card with one part of its text replaced. */
function changeCard(part: string, replacement: string): readonly string[] {
  expect(CARD).toContain(part); // or the test would change nothing and prove nothing
  return findFailures({ [PATH]: CARD.replace(part, replacement) });
}

it("accepts a repository that is documented as it should be", () => {
  expect(findFailures({})).toEqual([]);
});

describe("module cards", () => {
  it("must exist", () => {
    expect(findFailures({ [PATH]: undefined })).toEqual([
      `FAIL  module cards — ${PATH} is missing. Write the card of the module: its id as the title, then the seven ` +
        "headings of docs/PLAN.md §7.2.",
    ]);
  });

  it("have the seven headings of the plan", () => {
    const plan = readFileSync(new URL("../../docs/PLAN.md", import.meta.url), "utf8");
    const [, section = ""] = /^### 7\.2 .*?$(.*?)^### /ms.exec(plan) ?? [];
    const named = [...section.matchAll(/`([^`]+)`/g)].map(([, name = ""]) => name);

    expect(named.filter((name) => CARD_HEADINGS.includes(name))).toEqual(CARD_HEADINGS);
  });

  it.each([
    {
      name: "a heading that is missing",
      part: "## Switches\nNone: it is a rule of the core.\n\n",
      replacement: "",
      problem:
        ':15 "## How to extend it" stands where "## Switches" belongs. Write the seven headings of',
    },
    {
      name: "a last heading that is missing",
      part: "## How to remove it\n",
      replacement: "",
      problem:
        ' ends before "## How to remove it". Write the seven headings of docs/PLAN.md §7.2, in their order.',
    },
    {
      name: "the headings in another order",
      part: "## Data it owns\nNone.\n\n## Switches",
      replacement: "## Switches\nNone.\n\n## Data it owns",
      problem:
        ':12 "## Switches" stands where "## Data it owns" belongs. Write the seven headings of',
    },
    {
      name: "a heading too many",
      part: "Delete the folder.\n",
      replacement: "Delete the folder.\n\n## History\nLong.\n",
      problem:
        ':24 "## History" is one heading too many. Put its text under one of the seven, or into the code.',
    },
    {
      name: "the title of another module",
      part: "# core.notes",
      replacement: "# core.marks",
      problem: ':1 does not begin with the name of its module. Write "# core.notes" there.',
    },
    {
      name: "a heading with nothing under it",
      part: "Delete the folder.\n",
      replacement: "\n",
      problem:
        ':21 says nothing under "## How to remove it". Write one sentence, also when the answer is "None"',
    },
    {
      name: "more than 40 lines",
      part: "Notes.",
      replacement: "Notes.\n".repeat(19),
      problem:
        " has 41 lines, at most 40 are allowed. Move the details to the code they are about, as comments.",
    },
  ])("refuses $name", ({ part, replacement, problem }) => {
    expect(changeCard(part, replacement)).toEqual([
      expect.stringContaining(`FAIL  module cards — ${PATH}${problem}`),
    ]);
  });

  it.each(["", "<!-- To do:\nsay it -->", "-", "### Counting", "```\n```"])(
    "refuses a heading under which nobody reads a sentence: %j",
    (body) => {
      expect(changeCard("Notes.", body)).toEqual([
        expect.stringContaining(`${PATH}:3 says nothing under "## What it is for"`),
      ]);
    },
  );

  it("may show code that looks like a heading", () => {
    expect(changeCard("Notes.", "Notes.\n```\n## Not a heading\n```")).toEqual([]);
  });

  it("may have exactly 40 lines", () => {
    expect(changeCard("Notes.", "Notes.\n".repeat(19).trimEnd())).toEqual([]);
  });
});

describe("cards name doors and events", () => {
  it("refuses a card that does not name what the door exports", () => {
    expect(changeCard("countNotes(notes)", "countAll(notes)")).toEqual([
      `FAIL  cards name doors and events — ${PATH}:6 does not name countNotes under "## Its door", but the code has ` +
        "it. Write what it is for.",
    ]);
  });

  it("wants the whole name, under the heading it belongs to", () => {
    const missing = [expect.stringContaining('does not name countNotes under "## Its door"')];

    expect(changeCard("`countNotes(notes)`", "`countNotesTwice()`")).toEqual(missing);
    expect(
      findFailures({
        [PATH]: CARD.replace("Notes.", "For countNotes.").replace("`countNotes(notes)`", "One"),
      }),
    ).toEqual(missing);
  });

  it("finds a name without backticks, also at the end of a sentence", () => {
    expect(changeCard("It sends `note.changed`.", "It sends note.changed.")).toEqual([]);
    expect(changeCard("`coreNotes`: the manifest.", "The manifest is coreNotes.")).toEqual([]);
  });

  it("says once that a heading is missing", () => {
    expect(changeCard("## Its door\n", "")).toEqual([
      expect.stringContaining('stands where "## Its door" belongs'),
    ]);
  });

  it("refuses a card that does not name an event of the manifest", () => {
    expect(changeCard("It sends `note.changed`.", "Nothing.")).toEqual([
      expect.stringContaining('does not name note.changed under "## Hears and sends"'),
    ]);
  });

  it("looks at every door of the module, so also at its bodies and its kit", () => {
    const files = {
      "packages/core/package.json":
        '{ "name": "@app/core", "exports": { "./notes/memory": "./src/notes/memory.ts" } }',
      [`${NOTES}/memory.ts`]: "/** Keeps notes. */\nexport const createMemory = 1;",
    };

    expect(findFailures(files)).toEqual([expect.stringContaining("does not name createMemory")]);
  });

  it("looks at the index.ts of a module that its package does not export, like those of the app", () => {
    const files = {
      "packages/core/package.json": '{ "name": "@app/core" }',
      [PATH]: CARD.replace("countNotes", "countAll"),
    };

    expect(findFailures(files)).toEqual([expect.stringContaining("does not name countNotes")]);
  });

  it("does not ask for what a folder with a longer name exports", () => {
    const files = {
      "packages/core/package.json":
        '{ "name": "@app/core", "exports": { "./extra": "./src/notes-extra/index.ts" } }',
      [`${NOTES}-extra/index.ts`]: "/** Another thing. */\nexport const extra = 1;",
    };

    expect(findFailures(files)).toEqual([]);
  });

  it("lets a card leave out a type", () => {
    const files = {
      [`${NOTES}/index.ts`]: `${FILES[`${NOTES}/index.ts`] ?? ""}export type { Note } from "./note.ts";`,
      [`${NOTES}/note.ts`]: "/** A note. */\nexport interface Note { readonly text: string }",
    };

    expect(findFailures(files)).toEqual([]);
  });
});
