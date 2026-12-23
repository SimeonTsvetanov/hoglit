import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import type { ModuleId } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { ExpectedFailure } from "../shared/expected-failure.ts";
import { CHECKS } from "./checks.ts";
import { chooseModules, type ListedModule } from "./choose-modules.ts";
import { tryEach } from "./try-each.ts";
import type { Attempt } from "./try-without.ts";

const PASSED: Attempt = { removal: { deleted: [], changed: [] }, failed: undefined, seconds: 1 };

const module = (id: ListedModule["id"], needs: readonly ModuleId[] = []): ListedModule => ({
  id,
  needs,
  switchedOff: { by: ["release"], readerNotices: "Nothing" },
});

/** Tries every module that has a switch, and returns what was tried, what was written and how it ended. */
function tryAll(
  modules: readonly ListedModule[],
  attempts: Readonly<Partial<Record<ModuleId, () => Attempt>>> = {},
): { tried: readonly ModuleId[]; written: string; end: unknown } {
  const tried: ModuleId[] = [];
  let written = "";
  let end: unknown;
  try {
    tryEach(chooseModules([], modules), modules, {
      tryOne: (id) => {
        tried.push(id);
        return attempts[id]?.() ?? PASSED;
      },
      write: (text) => {
        written += text;
      },
    });
  } catch (error) {
    end = error;
  }
  return { tried, written, end };
}

describe("tryEach", () => {
  const [typeCheck] = CHECKS;
  if (typeCheck === undefined) throw new Error("CHECKS is empty.");

  it("ends well when every module could go", () => {
    const { tried, written, end } = tryAll([module("feature.notes"), module("feature.stats")]);
    expect(tried).toEqual(["feature.notes", "feature.stats"]);
    expect(written).toMatch(/^feature\.notes\n {2}PASS[^]*\nfeature\.stats\n {2}PASS/);
    expect(end).toBeUndefined();
  });

  it("goes on after a red module and names every red one at the end", () => {
    const failed = { check: typeCheck, output: "a.ts: wrong" };
    const { tried, end } = tryAll(
      [module("feature.notes"), module("feature.stats"), module("feature.lookup")],
      {
        "feature.notes": () => ({ ...PASSED, failed }),
        "feature.lookup": () => ({ ...PASSED, failed }),
      },
    );
    expect(tried).toEqual(["feature.notes", "feature.stats", "feature.lookup"]);
    expect(end).toEqual(
      new ExpectedFailure(
        "removal: FAIL for feature.notes, feature.lookup. What to do stands above.",
      ),
    );
  });

  it("goes on after a module that could not be taken out, and says why under its id", () => {
    const { tried, written, end } = tryAll([module("engine.epub"), module("feature.notes")], {
      "engine.epub": () => {
        throw new ExpectedFailure("engine.epub is not in its folder:\nmove it there.");
      },
    });
    expect(tried).toEqual(["engine.epub", "feature.notes"]);
    expect(written).toContain(
      "engine.epub\n  FAIL     not tried. engine.epub is not in its folder:\n  move it there.\n",
    );
    expect(end).toBeInstanceOf(ExpectedFailure);
  });

  it("does not hide a mistake of our own", () => {
    const { end } = tryAll([module("feature.notes")], {
      "feature.notes": () => {
        throw new TypeError("a mistake");
      },
    });
    expect(end).toEqual(new TypeError("a mistake"));
  });

  it("does not try a module that others need, and is not red for it", () => {
    const { tried, written, end } = tryAll([
      module("engine.speech"),
      module("feature.readaloud", ["engine.speech"]),
    ]);
    expect(tried).toEqual(["feature.readaloud"]);
    expect(written).toContain("engine.speech\n  SKIP");
    expect(end).toBeUndefined();
  });

  it("is red when a module that is never off needs one with a switch", () => {
    const reader: ListedModule = {
      id: "feature.reader",
      needs: ["engine.speech"],
      switchedOff: "never",
    };
    const { tried, end } = tryAll([module("engine.speech"), reader]);
    expect(tried).toEqual([]);
    expect(end).toBeInstanceOf(ExpectedFailure);
  });
});

it("`pnpm test:removal` ends as failed with the sentence of a failure", () => {
  const command = fileURLToPath(new URL("../removal-test.ts", import.meta.url));
  const { status, stderr } = spawnSync(process.execPath, [command, "feature.nots"], {
    encoding: "utf8",
  });
  expect(status).toBe(1);
  expect(stderr).toMatch(/^feature\.nots: no module of MODULES that can be switched off\./m);
});
