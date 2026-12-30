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

  it("says neither what a reader misses without it, nor where its public words stand", () => {
    const line =
      '  what: "One",\n  switchedOff: { by: ["release"], readerNotices: "No \\"book\\"" },\n';
    expect(withoutDescription(line)).toBe(
      '\n  switchedOff: { by: ["release"], readerNotices:"" },\n',
    );
    const lines = '  what: "One",\n    readerNotices:\n      "No book",\n  publicWords: "none",\n';
    expect(withoutDescription(lines)).toBe('\n    readerNotices:\n"",\n\n');
  });

  it("names no core rule and no wave", () => {
    const lines =
      '  wave: 5,\n  what: "One",\n  needs: [\n    "core.text",\n    "shell.look",\n  ],\n';
    expect(withoutDescription(lines)).toBe('\n\n  needs: [\n    \n    "shell.look",\n  ],\n');
    expect(withoutDescription('  what: "One",\n  needs: ["core.a", "core.b-c"],\n')).toBe(
      "\n  needs: [ ],\n",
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
