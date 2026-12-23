// The recipes here are made up and followed in a small folder of their own; `pnpm test:recipes` follows the real ones.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { type RepositoryCopy, runIn } from "../shared/repository-copy.ts";
import type { Forgotten, Recipe } from "./read-recipes.ts";
import { runRecipe } from "./run-recipe.ts";

/** Writes `b` into the list and makes `b.txt`; the proof asks for both. */
const RECIPE: Recipe = {
  name: "A letter",
  steps: [
    [{ change: { path: "list.txt", before: ["a"], after: ["a", "b"] } }],
    [{ command: "touch b.txt" }],
  ],
  proof: ["grep b list.txt", "ls b.txt"],
  forgotten: [{ step: 1, command: "cat list.txt; false", says: "a" }],
  needsHand: false,
};

describe("following a recipe", () => {
  let copy: RepositoryCopy;
  const read = (path: string): string => readFileSync(join(copy.folder, path), "utf8");

  beforeEach(() => {
    const folder = mkdtempSync(join(tmpdir(), "recipe-test-"));
    copy = {
      folder,
      run: (command, ...words) => runIn(folder, command, words),
      remove: () => {
        rmSync(folder, { recursive: true });
      },
    };
    copy.run("git", "init", "--quiet");
    writeFileSync(join(folder, "list.txt"), "a\n");
    return copy.remove;
  });

  it("leaves what it added for the next one, after trying it without a step", () => {
    runRecipe(RECIPE, copy);
    expect(read("list.txt")).toBe("a\nb\n");
    expect(existsSync(join(copy.folder, "b.txt"))).toBe(true);
  });

  it("takes everything back when a person still has something to do", () => {
    runRecipe({ ...RECIPE, needsHand: true }, copy);
    expect(read("list.txt")).toBe("a\n");
    expect(existsSync(join(copy.folder, "b.txt"))).toBe(false);
  });

  it("changes every file that a pattern means, and puts in the number that the command gave", () => {
    const steps: Recipe["steps"] = [
      [
        { command: "echo x > 012-add.ts; echo x > 012-keep.ts; echo '  new  steps/012-add.ts'" },
        { change: { path: "*-*.ts", before: ["x"], after: ["version <number>"] } },
      ],
    ];
    runRecipe({ ...RECIPE, steps, proof: [], forgotten: [] }, copy);
    expect(read("012-add.ts") + read("012-keep.ts")).toBe("version 12\nversion 12\n");
  });

  /** Follows these steps, and then again without the one that the claim is about. */
  const tryClaim = (steps: Recipe["steps"], claim: Forgotten) => () => {
    runRecipe({ ...RECIPE, steps, proof: [], forgotten: [claim] }, copy);
  };

  it("leaves out only the step that is forgotten, and follows those before and after it", () => {
    const steps = ["a", "b", "c"].map((letter) => [{ command: `touch ${letter}.txt` }]);
    const command = 'echo "there: $(echo ?.txt)"; false';
    expect(tryClaim(steps, { step: 2, command, says: "there: a.txt c.txt" })).not.toThrow();
  });

  it("finds a message that a tool has broken over two lines", () => {
    const command = "printf 'no\\n  letter'; false";
    expect(tryClaim(RECIPE.steps, { step: 1, command, says: "no letter" })).not.toThrow();
  });

  it("does not take a mistake of its own for a step that is missed", () => {
    // Only without the first step is there still a folder in the place of the file, which cannot be read as one.
    mkdirSync(join(copy.folder, "b"));
    writeFileSync(join(copy.folder, "b/old.txt"), "");
    const newFile = { path: "b", before: [], after: ["b"] };
    const steps = [[{ command: "rm -r b" }], [{ change: newFile }]];
    expect(tryClaim(steps, { step: 1, command: "false", says: "" })).toThrow("EISDIR");
  });

  it.each<[string, Partial<Recipe>, string]>([
    [
      "the step whose place is gone",
      { steps: [[{ change: { path: "list.txt", before: ["z"], after: [] } }]] },
      'docs/EXTENDING.md, "A letter", step 1: list.txt does not hold these lines',
    ],
    [
      "the step whose files are gone",
      { steps: [[{ change: { path: "*.css", before: ["z"], after: [] } }]] },
      "step 1: no file fits *.css",
    ],
    [
      "the step whose command fails",
      { steps: [[], [{ command: "echo broken; exit 2" }]] },
      "step 2: `echo broken; exit 2` failed:\nbroken",
    ],
    [
      "the step whose number no command gave",
      { steps: [[{ change: { path: "c.txt", before: [], after: ["version <number>"] } }]] },
      "step 1: c.txt needs <number>, but no command before it",
    ],
    ["the proof", { proof: ["ls c.txt"] }, "proof: `ls c.txt` failed"],
    [
      "a step that nobody misses",
      { forgotten: [{ step: 2, command: "cat list.txt", says: "b" }] },
      "forgotten step 2: `cat list.txt` should say `b`, but nothing turned red",
    ],
    [
      "a message that has changed",
      { forgotten: [{ step: 2, command: "ls b.txt", says: "no letter" }] },
      "but it failed with another message",
    ],
  ])("names %s", (_, own, problem) => {
    expect(() => {
      runRecipe({ ...RECIPE, ...own }, copy);
    }).toThrow(problem);
  });
});
