import { describe, expect, it } from "vitest";
import { FILES, findFailures, NOTES } from "./test/made-up-documentation.ts";

const DOCUMENT = "docs/GUIDE.md";

/** Returns what the check says about a document with one sentence. */
function check(sentence: string): readonly string[] {
  return findFailures({ [DOCUMENT]: `# Guide\n\n${sentence}\n` });
}

describe("named files exist", () => {
  it("refuses a file that is not there", () => {
    expect(check("See `docs/GONE.md`.")).toEqual([
      `FAIL  named files exist — ${DOCUMENT}:3 names docs/GONE.md, which is not there. Correct the path, or bring the ` +
        'file back. A file still to come stands under "Files" of its task (docs/PLAN.md §12, or the list of its ' +
        "wave, docs/WAVE-<n>.md §3) with its full name: of ui/* only the folder may be named. A made-up one stands in quotes or has a part like <name>.",
    ]);
  });

  it("knows a folder of ours that begins with a dot", () => {
    const files = { ".github/workflows/ci.yml": "", [DOCUMENT]: "See `.github/actions/setup`." };

    expect(findFailures(files)).toEqual([
      expect.stringContaining("names .github/actions/setup, which is not there"),
    ]);
  });

  it("refuses a link that leads nowhere", () => {
    expect(check("See [the plan](PLANS.md).")).toEqual([
      `FAIL  named files exist — ${DOCUMENT}:3 links to PLANS.md, which is not there. Correct the path, seen from the ` +
        "folder of this file.",
    ]);
  });

  it.each([
    "`docs/PLAN.md`",
    "`PLAN.md`",
    "`./PLAN.md`",
    "`../structure.config.json`",
    "docs/PLAN.md.",
    `\`${NOTES}/\``,
    "`notes/count.ts`",
    "[Plan](PLAN.md)",
    '[Plan](./PLAN.md#tasks "The plan")',
    "[Core](../packages/core/)",
    "[Here](#guide)",
    "[Web](https://example.com/docs/gone.md)",
    "[Mail](mailto:a@example.com)",
    "[Print](PLAN.md?print)",
    "`docs/PLAN.md:12`",
    "`node notes/count.ts --check docs/PLAN.md`",
  ])("finds %s", (pointer) => {
    expect(check(`See ${pointer}`)).toEqual([]);
  });

  it.each([
    "`docs/gone/`",
    "docs/GONE.md",
    "`gone.ts`",
    "`gone.json`",
    "`gone.sql`",
    "`gone.yml`",
    "`ount.ts`",
    "`docs/GONE.md §7`",
    "`GONE.md §7`",
    "`docs/gone.ts:12`",
    "`docs/GONE.md:12-14`",
    "`docs/GONE.md:12:5`",
    "`docs/GONE.md#title`",
    "`node docs/gone.ts --check`",
    "`cat docs/GONE.md;`",
    "`cat docs/GONE.md:12 docs/PLAN.md`",
    "`docs/GONE.md, §7`",
    "./docs/GONE.md",
    "**docs/GONE.md**",
    "*docs/GONE.md*.",
    "`./notes/count.ts`",
    "`notes/gone.ts`",
    "[Plan](docs/PLAN.md)",
    '[Plan](GONE.md "The plan")',
  ])("misses %s", (pointer) => {
    expect(check(`See ${pointer}`)).toEqual([expect.stringMatching(/GUIDE\.md:3 (names|links)/)]);
  });

  it.each([
    { pointer: "`features/<name>/ui.ts`", why: "a part is left open" },
    { pointer: "`docs/*.gone`", why: "a pattern names no single file" },
    { pointer: "docs/gone-<name>.md", why: "a part is left open, also without backticks" },
    { pointer: "docs/gone.*.ts", why: "a pattern names no single file, also without backticks" },
    { pointer: "docs/gone.{a,b}.ts", why: "it names two files at once, also without backticks" },
    { pointer: "*-gone.ts", why: "a pattern may begin with its star" },
    { pointer: "docs/*-gone.ts", why: "the star may stand after a folder" },
    { pointer: "docs/*gone.ts", why: "what follows the star is only a piece of a name" },
    { pointer: "docs/gone/*", why: "a pattern names no single file, also without backticks" },
    { pointer: "`The large screens.md`", why: "it is a title with spaces" },
    { pointer: "`docs/NNN-title.md`", why: "the number is left open" },
    { pointer: '"docs/GONE.md"', why: "what stands in quotes is an example" },
    { pointer: "`zod/mini`", why: "no folder of ours begins like this" },
    { pointer: "Node.js", why: "it is a program" },
    { pointer: "`.tsx`", why: "it is an ending" },
    { pointer: "https://example.com/docs/gone.md", why: "it is an address" },
    { pointer: "`docs/dist/a.html`", why: "a build writes it" },
    { pointer: "`reports/Research.md`", why: "it lies in the forge repository" },
  ])("does not ask for $pointer: $why", ({ pointer }) => {
    expect(check(`See ${pointer}`)).toEqual([]);
  });

  it.each([
    "`docs/TOUR.md`",
    "`TOUR.md`",
    "`steps/later.ts`",
    `\`${NOTES}/steps\``,
    `\`${NOTES}/ui\``,
    "`notes/sentence.ts`",
    `\`${NOTES}/marks\``,
  ])("accepts %s, which a task of the plan or of a wave will write", (pointer) => {
    expect(check(`See ${pointer}`)).toEqual([]);
  });

  it.each(["docs/WAVE-2-notes.md", "docs/adr/WAVE-2.md"])(
    "takes no planned file from %s, which is no task list",
    (path) => {
      const notes = { [path]: "# Notes\n\n- Files: `docs/LATER.md`\n- Depends on: T-01\n" };

      expect(findFailures({ ...notes, "note.md": "See docs/LATER.md." })).toContainEqual(
        expect.stringContaining("note.md:1 names docs/LATER.md"),
      );
    },
  );

  it.each(["ui/button.ts", "marks/comma.ts"])(
    "knows of a pattern in a task list only the folder: not %s",
    (file) => {
      expect(check(`See \`${NOTES}/${file}\``)).toEqual([
        expect.stringContaining(`names ${NOTES}/${file}`),
      ]);
    },
  );

  it("refuses a link to a file that is still to come", () => {
    expect(check("See [the tour](TOUR.md)")).toEqual([expect.stringContaining("links to TOUR.md")]);
  });

  it.each(["docs/PLAN.md", "docs/WAVE-1.md", "docs/GLOSSARY.md"])("holds in %s", (path) => {
    expect(findFailures({ [path]: `${FILES[path] ?? ""}\nSee \`gone.ts\`.\n` })).toEqual([
      expect.stringMatching(/names gone\.ts/),
    ]);
  });

  it("lets an entry of an append-only document name what is gone", () => {
    expect(findFailures({ "LEARNINGS.md": "Seen in `gone.ts`, docs/PLAN.md §9." })).toEqual([]);
  });

  it("reads comments, and no code", () => {
    const path = `${NOTES}/other.ts`;

    expect(findFailures({ [path]: 'const a = "docs/GONE.md"; // See `docs/PLAN.md`.' })).toEqual(
      [],
    );
    expect(findFailures({ [path]: "const a = 1;\n/** See gone.ts. */\nconst b = a;" })).toEqual([
      expect.stringContaining(`${path}:2 names gone.ts`),
    ]);
  });
});
