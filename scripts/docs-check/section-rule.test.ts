import { describe, expect, it } from "vitest";
import { findFailures } from "./test/made-up-documentation.ts";

const DOCUMENT = "docs/GUIDE.md";

function check(sentence: string): readonly string[] {
  return findFailures({ [DOCUMENT]: `# Guide\n\n## Set-up\n${sentence}\n` });
}

describe("cited sections exist", () => {
  it("refuses a number that no heading has", () => {
    expect(check("See `docs/PLAN.md` §1.2.")).toEqual([
      `FAIL  cited sections exist — ${DOCUMENT}:4 cites §1.2 of docs/PLAN.md, which has no such heading. Cite the ` +
        "number or the title that stands there.",
    ]);
  });

  it("refuses a title that no heading has", () => {
    expect(check('See docs/GUIDE.md, "Setup".')).toEqual([
      expect.stringContaining('cites "Setup" of docs/GUIDE.md, which has no such heading'),
    ]);
  });

  it.each([
    "PLAN §1",
    "docs/PLAN.md §1.1",
    "`PLAN.md` §1–§2",
    "PLAN §1, §1.1 and §2",
    "PLAN, §2",
    'docs/PLAN.md, "The rule"',
    '`docs/GUIDE.md`, "Set-up"',
    "CODE §2",
    "SYSTEM-PLAN §9",
    "the forge's design §9",
  ])("accepts %s", (citation) => {
    expect(check(`See ${citation}.`)).toEqual([]);
  });

  it.each([
    "PLAN §1, §3",
    "PLAN §1 and §3",
    "PLAN §1 or §3",
    "PLAN §1 to §3",
    "PLAN §1; §3",
    "PLAN §1/§3",
    "PLAN §1–§3",
    "PLAN §1-§3",
    "PLAN (§3)",
    "[the plan](PLAN.md) §3",
    "**docs/PLAN.md** §3",
    "**[the plan](PLAN.md)** §3",
    "*PLAN*, §3",
    "CODE §3",
    "`PLAN.md`,\n§3",
  ])("reads all of %s", (citation) => {
    expect(check(`See ${citation}.`)).toEqual([
      expect.stringContaining("cites §3 of docs/PLAN.md"),
    ]);
  });

  it("knows the documents of docs/, each by its own name", () => {
    const files = { "docs/ARCHITECTURE.md": "# Layers", "docs/adr/001-a.md": "", "a.md": "" };
    const cite = (sentence: string): readonly string[] =>
      findFailures({ ...files, "scripts/a.ts": `// ${sentence}` });

    expect(cite("See ARCH §9.")).toEqual([
      expect.stringContaining("cites §9 of docs/ARCHITECTURE.md"),
    ]);
    expect(cite("See 001-a §9 and a.md §9.")).toEqual([]);
  });

  it("copes with a document whose name has signs of a pattern", () => {
    expect(findFailures({ "docs/C++(.md": "# C" })).toEqual([]);
  });

  it("reads a citation that goes on in the next line of a comment", () => {
    const comment = '// What it does: docs/GUIDE.md,\n// "Setup".';

    expect(findFailures({ [DOCUMENT]: "## Set-up", "scripts/a.ts": comment })).toEqual([
      expect.stringContaining('scripts/a.ts:1 cites "Setup" of docs/GUIDE.md'),
    ]);
    const broken = '// What it does: docs/PLAN.md, "The first\n// part".';
    expect(findFailures({ "scripts/a.ts": broken })).toEqual([]);
  });
});
