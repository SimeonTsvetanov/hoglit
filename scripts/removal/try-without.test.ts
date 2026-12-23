// A small folder stands in for the copy, and its commands only answer. The real ones run in `pnpm test:removal`.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { beforeEach, describe, expect, it, onTestFinished } from "vitest";
import type { RepositoryCopy } from "../shared/repository-copy.ts";
import { CHECKS, runChecks } from "./checks.ts";
import { tryWithout } from "./try-without.ts";

const LIST = "app/src/modules.ts";
const FOLDER = "app/src/features/notes";

describe("tryWithout", () => {
  let folder: string;
  /** The commands that ran, and what the folder looked like then. */
  let commands: string[];

  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), "removal-test-"));
    commands = [];
    onTestFinished(() => {
      rmSync(folder, { recursive: true, force: true });
    });
    write(LIST, `import { featureNotes } from "${FOLDER}";\nconst MODULES = [featureNotes];`);
    write("packages/core/src/contracts/errors.ts", "const ERROR_CODES = {};");
    write(`${FOLDER}/module.ts`, "");
  });

  function write(path: string, text: string): void {
    mkdirSync(dirname(join(folder, path)), { recursive: true });
    writeFileSync(join(folder, path), text);
  }

  /** The folder as a copy in which one command fails. */
  const copyThatFailsAt = (failing: string | undefined) => (): RepositoryCopy => ({
    folder,
    run: (...words) => {
      const command = words.join(" ");
      commands.push(command);
      const isGone = !existsSync(join(folder, FOLDER));
      expect([isGone, readFileSync(join(folder, LIST), "utf8")]).toEqual([
        true,
        "\nconst MODULES = [];",
      ]);
      return command === failing
        ? { command, status: 1, output: "wrong" }
        : { command, status: 0, output: "" };
    },
    remove: () => {
      rmSync(folder, { recursive: true });
    },
  });

  it("runs every check on a copy without the module, and deletes the copy", () => {
    const { failed, removal } = tryWithout("feature.notes", copyThatFailsAt(undefined));
    expect(failed).toBeUndefined();
    expect(removal.deleted).toEqual([FOLDER]);
    expect(commands).toEqual([
      "pnpm exec tsc -b --stopBuildOnErrors",
      "pnpm build",
      "pnpm test",
      "pnpm exec playwright test --config scripts/removal",
    ]);
    expect(existsSync(folder)).toBe(false);
  });

  it("stops at the first check that fails", () => {
    const { failed } = tryWithout("feature.notes", copyThatFailsAt("pnpm build"));
    expect(failed).toEqual({ check: CHECKS[1], output: "wrong" });
    expect(commands).toHaveLength(2);
    expect(existsSync(folder)).toBe(false);
  });

  it("deletes the copy also when the module is not found in it", () => {
    expect(() => tryWithout("feature.stats", copyThatFailsAt(undefined))).toThrow(
      "feature.stats is not in app/src/features/stats",
    );
    expect(existsSync(folder)).toBe(false);
  });
});

describe("runChecks", () => {
  it("takes a command that was killed, and so has no status, for a failed one", () => {
    const run = (): ReturnType<RepositoryCopy["run"]> => ({
      command: "pnpm",
      status: null,
      output: "killed",
    });
    expect(runChecks({ run })).toEqual({ check: CHECKS[0], output: "killed" });
  });
});
