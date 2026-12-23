// Writes drafts into a folder of its own.
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Draft } from "./draft.ts";
import { ExpectedFailure } from "../shared/expected-failure.ts";
import { openRepository, writeDraft } from "./repository.ts";

describe("writeDraft", () => {
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "draft-"));
    writeFileSync(join(root, "list.ts"), "const LIST = [];\n");
  });

  afterEach(() => {
    rmSync(root, { recursive: true });
  });

  const read = (path: string): string => readFileSync(join(root, path), "utf8");
  const draftOf = (newFiles: Draft["newFiles"]): Draft => ({
    name: "made-up",
    newFiles,
    changedFiles: { "list.ts": "const LIST = [\na\n]" },
    note: "Rest afterwards.",
  });

  it("creates the folders, formats the code, leaves documents alone and says what it did", async () => {
    const message = await writeDraft(
      root,
      draftOf({ "a/b/c.ts": "f( 1 )", "a/README.md": "*  a" }),
    );
    expect(read("a/b/c.ts")).toBe("f(1);\n");
    expect(read("a/README.md")).toBe("*  a");
    expect(read("list.ts")).toBe("const LIST = [a];\n");
    expect(message).toBe(
      [
        "A draft of made-up. It passes `pnpm verify` and is not finished.",
        "  new      a/b/c.ts",
        "  new      a/README.md",
        "  changed  list.ts",
        "Next: settle every TODO(made-up), and the todo tests that `pnpm test` counts. Then run `pnpm verify`.",
        "Rest afterwards.",
        "",
      ].join("\n"),
    );
  });

  it("writes nothing at all when one of the files is there", async () => {
    writeFileSync(join(root, "b.ts"), "mine");
    const written = writeDraft(root, draftOf({ "a.ts": "a", "b.ts": "b" }));
    await expect(written).rejects.toThrow(
      "b.ts: there already, and no file is overwritten. Choose another name, or delete what is there first. " +
        "Nothing was written.",
    );
    expect(read("b.ts")).toBe("mine");
    expect(readdirSync(root).toSorted()).toEqual(["b.ts", "list.ts"]);
    expect(read("list.ts")).toBe("const LIST = [];\n");
  });

  it("names a file that was no code before the draft, and the line to repair", async () => {
    const conflict = "const LIST = [];\n<<<<<<< HEAD\n";
    writeFileSync(join(root, "list.ts"), conflict);
    const changedFiles = { "list.ts": `import "./a.ts";\n${conflict}` };
    const written = writeDraft(root, { ...draftOf({ "a.ts": "a" }), changedFiles });
    await expect(written).rejects.toThrow(ExpectedFailure);
    await expect(written).rejects.toThrow(
      /^list\.ts cannot be read as code \(.+ \(2:1\)\): repair it and run the command again\. Nothing was written\.$/,
    );
    expect(readdirSync(root)).toEqual(["list.ts"]);
    expect(read("list.ts")).toBe(conflict);
  });

  it.each([
    ["a new file", { newFiles: { "a.ts": "a", "b.ts": "const = 1" } }],
    ["a changed file", { changedFiles: { "list.ts": "const = 1" } }],
  ])(
    "writes nothing when the draft of %s is no code, a mistake of ours",
    async (_which, broken) => {
      const written = writeDraft(root, { ...draftOf({ "a.ts": "a" }), ...broken });
      await expect(written).rejects.toThrow(SyntaxError);
      expect(readdirSync(root)).toEqual(["list.ts"]);
      expect(read("list.ts")).toBe("const LIST = [];\n");
    },
  );

  describe("when the disk refuses a file halfway", () => {
    /** Expects a refusal that has taken everything back. */
    async function expectUndone(draft: Draft): Promise<void> {
      const before = readdirSync(root);
      const written = writeDraft(root, draft);
      await expect(written).rejects.toThrow(ExpectedFailure);
      await expect(written).rejects.toThrow(
        /^A file could not be written \(E.+\)\. Everything was put back: repair that and run the command again\.$/,
      );
      expect(readdirSync(root)).toEqual(before);
      expect(read("list.ts")).toBe("const LIST = [];\n");
    }

    it("removes the files and folders it created", async () => {
      await expectUndone(
        draftOf({ "a/b/c.ts": "c", "a/d.ts": "d", [`${"e".repeat(300)}.ts`]: "e" }),
      );
    });

    it("gives the changed files their old text", async () => {
      const changedFiles = { "list.ts": "const LIST = [a];", "no-such-folder/list.ts": "b" };
      await expectUndone({ ...draftOf({ "a.ts": "a" }), changedFiles });
    });

    it("leaves alone what appeared at the path since it looked", async () => {
      // A link to nothing: the first look calls it free, and creating a file there is refused.
      symlinkSync(join(root, "nothing"), join(root, "b.ts"));
      await expectUndone(draftOf({ "a.ts": "a", "b.ts": "b" }));
      expect(existsSync(join(root, "nothing"))).toBe(false);
    });
  });
});

describe("openRepository", () => {
  it("names a missing file and where to run the command", () => {
    expect(() => openRepository(tmpdir()).read("no-such.ts")).toThrow(
      "there is no no-such.ts here: run the command at the root of the repository",
    );
  });

  it("finds nothing in a folder that is not there", () => {
    expect(openRepository(tmpdir()).list("no-such-folder")).toEqual([]);
  });
});
