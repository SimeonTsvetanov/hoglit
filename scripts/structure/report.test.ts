import { describe, expect, it } from "vitest";
import { checkStructure } from "./report.ts";
import { RULES } from "./rules.ts";
import { changeSettings, makeRepository } from "./test/made-up-repository.ts";

const FILE = "packages/core/src/a.ts";

/** Checks `a.ts` and the door `index.ts` of core while a finding about `a.ts` waits for a task. */
function check(rule: string, code: string, doorCode = ""): ReturnType<typeof checkStructure> {
  const settings = changeSettings({ awaited: [{ rule, file: FILE, task: "T-99" }] });
  const door = { "packages/core/src/index.ts": doorCode };
  return checkStructure(
    makeRepository({ [FILE]: code, ...door, "structure.config.json": settings }),
    RULES,
  );
}

describe("a finding that waits for a task", () => {
  it("is printed with the task and does not fail", () => {
    const { text, hasFailed } = check("dead files", "");

    expect(hasFailed).toBe(false);
    expect(text).toMatch(/^WAIT {2}dead files — packages\/core\/src\/a\.ts .* Waits for T-99\.$/m);
    expect(text).not.toContain("PASS  dead files");
    expect(text).toContain("0 FAIL, 1 WAIT");
  });

  it("hides no other mistake in the same file", () => {
    const { text, hasFailed } = check("dead files", 'import "@app/platform";');

    expect(hasFailed).toBe(true);
    expect(text).toContain(`FAIL  layer boundaries — ${FILE}:1`);
  });

  it("is never about an import", () => {
    expect(check("layer boundaries", 'import "@app/platform";').text).toContain(
      `FAIL  layer boundaries — ${FILE}:1`,
    );
  });

  it("is never a circle, which begins with a file too", () => {
    const { text, hasFailed } = check("import cycles", 'import "./index.ts";', 'import "./a.ts";');

    expect(hasFailed).toBe(true);
    expect(text).toContain(`FAIL  import cycles — ${FILE} → `);
    expect(text).toContain('"import cycles" has no finding about the whole file');
  });

  it("fails when it is settled, so that its line cannot be forgotten", () => {
    const { text, hasFailed } = check("dead files", "", 'import "./a.ts";');

    expect(hasFailed).toBe(true);
    expect(text).toContain("1 FAIL, 0 WAIT");
    expect(text).toContain(
      `FAIL  awaited — ${FILE} waits for T-99, but "dead files" has no finding about the whole file, ` +
        'and one about an import cannot wait. Remove its line from "awaited" in structure.config.json.',
    );
  });

  it("fails under a name that no rule has, and is told so", () => {
    expect(check("dead file", "").text).toContain(
      `FAIL  awaited — ${FILE} waits for T-99, but no rule is called "dead file". ` +
        'Write the name in "awaited" as the report prints it, like "dead files".',
    );
  });
});
