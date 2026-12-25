import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { withoutDescription } from "../build/module-descriptions.ts";

const REPOSITORY = join(import.meta.dirname, "../..");

describe("a manifest in the build", () => {
  it("has no sentence, and every other line where it was", () => {
    expect(withoutDescription('a({\n  what: "One \\"book\\"",\n  needs: [],\n});\n')).toBe(
      "a({\n\n  needs: [],\n});\n",
    );
    expect(withoutDescription('a({\n  what:\n    "One book",\n  needs: [],\n});\n')).toBe(
      "a({\n\n\n  needs: [],\n});\n",
    );
    expect(withoutDescription("a({\n  what: 'One \"book\", it\\'s',\n  needs: [],\n});\n")).toBe(
      "a({\n\n  needs: [],\n});\n",
    );
  });

  it("stops the build without a sentence, or with two", () => {
    expect(withoutDescription("a({\n  needs: [],\n});\n")).toBeUndefined();
    expect(withoutDescription('  what: "One",\n  what: "Two",\n')).toBeUndefined();
  });

  it("is found in every module there is", () => {
    const manifests = globSync("{app,packages/*}/src/**/module.ts", { cwd: REPOSITORY })
      .map((file) => ({ file, code: readFileSync(join(REPOSITORY, file), "utf8") }))
      .filter(({ code }) => code.includes("defineModule("));
    expect(manifests.length).toBeGreaterThan(30);
    expect(manifests.filter(({ code }) => withoutDescription(code) === undefined)).toEqual([]);
  });
});
