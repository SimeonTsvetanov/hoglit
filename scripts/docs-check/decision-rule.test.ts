import { describe, expect, it } from "vitest";
import { FILES, findFailures } from "./test/made-up-documentation.ts";

const DECISIONS = "docs/DECISIONS.md";

function check(sentence: string): readonly string[] {
  return findFailures({ "scripts/a.ts": `// ${sentence}` });
}

describe("cited decisions exist", () => {
  it.each([
    {
      sentence: "As decided (A2).",
      problem: `cites A2, which ${DECISIONS} does not have. Correct the id, or write the decision down first. A name that is no decision stands in quotes: "A2".`,
    },
    {
      sentence: "TODO(T-02): later.",
      problem:
        "cites T-02, which is no task of docs/PLAN.md §12. Correct the number, or add the task there first.",
    },
    {
      sentence: "TODO(W1-99): later.",
      problem:
        "cites W1-99, which is no task of docs/WAVE-1.md §3. Correct the number, or add the task there first.",
    },
    {
      sentence: `As decided (${DECISIONS}, 2026-12-03).`,
      problem:
        `cites the decision of 2026-12-03, but no entry of ${DECISIONS} begins with it. Correct it, or write the ` +
        "decision down first.",
    },
  ])("refuses $sentence", ({ sentence, problem }) => {
    expect(check(sentence)).toEqual([`FAIL  cited decisions exist — scripts/a.ts:1 ${problem}`]);
  });

  it.each([
    { list: "docs/PLAN.md", task: "T-02" },
    { list: "docs/WAVE-1.md", task: "W1-02" },
  ])("refuses $task when $list has it but no decision", ({ list, task }) => {
    const longer = { [list]: `${FILES[list] ?? ""}### ${task} · More\n` };

    expect(findFailures({ ...longer, "scripts/a.ts": `// See ${task}.` })).toEqual([]);
    expect(findFailures({ ...longer, "scripts/a.ts": `// (${DECISIONS}, ${task})` })).toEqual([
      expect.stringContaining(`cites the decision of ${task}`),
    ]);
  });

  it("finds the tasks of the next wave in a document of its own, without a change here", () => {
    const next = { "docs/WAVE-2.md": "# Wave 2\n\n### W2-01 · Sound\n" };

    expect(findFailures({ ...next, "note.md": "See W2-01." })).toEqual([]);
    expect(findFailures({ ...next, "note.md": "See W2-02." })).toEqual([
      expect.stringContaining("cites W2-02, which is no task of docs/WAVE-2.md §3"),
    ]);
  });

  it.each([
    { path: "docs/PLAN.md", task: "W1-99" },
    { path: "docs/WAVE-1.md", task: "T-99" },
    { path: "docs/WAVE-1.md", task: "W2-01" },
    { path: "docs/WAVE-2-notes.md", task: "W2-01" },
    { path: "docs/adr/WAVE-2.md", task: "W2-01" },
  ])("does not count $task when it stands in $path", ({ path, task }) => {
    const stray = { [path]: `${FILES[path] ?? "# Notes\n"}\n### ${task} · Stray\n` };

    expect(findFailures({ ...stray, "note.md": `See ${task}.` })).toContainEqual(
      expect.stringContaining(`note.md:1 cites ${task}, which is no task`),
    );
  });

  it.each([
    `${DECISIONS}, 2026-12-01 and 2026-12-03`,
    `${DECISIONS}, 2026-12-02, 2026-12-03`,
    `\`${DECISIONS}\` (2026-12-03)`,
    "[the list](../docs/DECISIONS.md), 2026-12-03",
    `**${DECISIONS}**, 2026-12-03`,
    `**\`${DECISIONS}\`**, 2026-12-03`,
  ])("reads all of %s", (citation) => {
    expect(check(`See ${citation}.`)).toEqual([
      expect.stringContaining("cites the decision of 2026-12-03"),
    ]);
  });

  it("does not take a citation for the thing it cites", () => {
    const findInNote = (sentence: string): readonly string[] =>
      findFailures({
        [DECISIONS]: `${FILES[DECISIONS] ?? ""}  Seen on 2026-12-09 · T-05 waits.\n`,
        "docs/PLAN.md": `${FILES["docs/PLAN.md"] ?? ""}- Depends on: T-05\n`,
        "note.md": sentence,
      }).filter((line) => line.includes("note.md"));

    expect(findInNote("See T-05.")).toEqual([
      expect.stringContaining("cites T-05, which is no task"),
    ]);
    expect(findInNote(`See ${DECISIONS}, T-05.`)).toEqual([
      expect.stringContaining("cites T-05, which is no task"),
      expect.stringContaining("cites the decision of T-05"),
    ]);
    expect(findInNote(`See ${DECISIONS}, 2026-12-09.`)).toEqual([
      expect.stringContaining("cites the decision of 2026-12-09"),
    ]);
  });

  it.each([
    "A1",
    "A1a",
    "T-01",
    "W1-01",
    `${DECISIONS}, W1-01`,
    `\`${DECISIONS}\`, 2026-12-01`,
    `${DECISIONS}, T-01`,
    "DEC 2026-12-02",
    "S-002, a feature",
    "A9-extra",
    "H2, a heading",
    "WCAG 2.2, A11Y and ES2024",
    'the "A4" page',
    "§A9 of a book, x/A9 and #A9",
  ])("accepts %s", (citation) => {
    expect(check(`See ${citation}.`)).toEqual([]);
  });

  it("holds for the list of decisions itself", () => {
    const list = `${FILES[DECISIONS] ?? ""}- 2026-12-03 · **A2** More. · Replaces A9.\n`;

    expect(findFailures({ [DECISIONS]: list })).toEqual([
      expect.stringContaining(`${DECISIONS}:6 cites A9`),
    ]);
  });
});
