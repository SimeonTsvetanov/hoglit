// Runs the real command in a small folder on disk.
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it, vi } from "vitest";
import { writeMadeUpFiles } from "../../app/test/made-up-files.ts";
import { RECORD_FILE } from "./release-record.ts";
import { readReleaseRecord } from "./step-files.ts";

const COMMAND = fileURLToPath(new URL("main.ts", import.meta.url));
const STEP = "packages/platform/src/storage/steps/001-word";

// Each run starts Node anew, which a busy computer does slowly.
vi.setConfig({ testTimeout: 30_000 });

it("records a new step once, without its test, and refuses a changed one", () => {
  const root = writeMadeUpFiles({
    [RECORD_FILE]: '{ "released": {}, "waitForFirstBook": [] }',
    [`${STEP}.ts`]: "export const wordStep = {};",
    [`${STEP}.test.ts`]: "",
    [`${STEP}.json`]: "{}",
  });
  const run = (): { status: number | null; stdout: string; stderr: string } =>
    spawnSync(process.execPath, [COMMAND], { cwd: root, encoding: "utf8" });

  expect(run()).toMatchObject({ status: 0, stdout: expect.stringContaining("001-word") as string });
  expect(Object.keys(readReleaseRecord(root).released)).toEqual(["001-word.json", "001-word.ts"]);

  // Written in another form than the command writes it, so that a needless new file would show.
  const recorded = JSON.stringify(readReleaseRecord(root));
  writeFileSync(join(root, RECORD_FILE), recorded);
  expect(run().stdout).toBe("steps:record: nothing to add\n");
  expect(readFileSync(join(root, RECORD_FILE), "utf8")).toBe(recorded);

  writeFileSync(join(root, `${STEP}.ts`), "export const wordStep = { number: 1 };");
  expect(run()).toMatchObject({
    status: 1,
    stderr: expect.stringContaining("has changed") as string,
  });
  expect(readFileSync(join(root, RECORD_FILE), "utf8")).toBe(recorded);
});
