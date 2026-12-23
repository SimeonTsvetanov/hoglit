// Runs the real command on a small repository on disk.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { RULES } from "./rules.ts";
import { changeSettings } from "./test/made-up-repository.ts";

const COMMAND = fileURLToPath(new URL("main.ts", import.meta.url));
const CORE = "packages/core/src/index.ts";

describe("the structure check", () => {
  let folder: string;

  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), "structure-"));
    write("structure.config.json", changeSettings({}));
    write("AGENTS.md", "");
    write("STATUS.md", "");
    write("packages/core/package.json", '{"name":"@app/core","exports":{".":"./src/index.ts"}}');
    write("packages/platform/package.json", '{"name":"@app/platform"}');
  });

  afterEach(() => {
    rmSync(folder, { recursive: true });
  });

  function write(path: string, text: string): void {
    mkdirSync(dirname(join(folder, path)), { recursive: true });
    writeFileSync(join(folder, path), text);
  }

  function run(): { status: number | null; stdout: string; stderr: string } {
    return spawnSync(process.execPath, [COMMAND], { cwd: folder, encoding: "utf8" });
  }

  it("passes and names every rule", () => {
    write(CORE, "export const a = 1;");

    const { status, stdout } = run();

    expect(status).toBe(0);
    expect(stdout).toContain("PASS  layer boundaries\n");
    expect(stdout).toContain(`structure: ${String(RULES.length)} rules, 1 files, 0 FAIL, 0 WAIT\n`);
  });

  it("fails and prints the line that says what to repair", () => {
    write(CORE, 'import "@app/platform";');

    const { status, stdout } = run();

    expect(status).toBe(1);
    expect(stdout).toContain(`FAIL  layer boundaries — ${CORE}:1 imports "@app/platform"`);
  });

  it("prints a finding that waits for a task, and passes", () => {
    const file = "packages/core/src/dead.ts";
    write(file, "");
    write(
      "structure.config.json",
      changeSettings({ awaited: [{ rule: "dead files", file, task: "T-99" }] }),
    );

    const { status, stdout } = run();

    expect(status).toBe(0);
    expect(stdout).toContain(`WAIT  dead files — ${file}`);
  });

  it("does not look into installed packages and built files", () => {
    write(CORE, "");
    write("node_modules/other/index.js", 'import "@/anything";');
    write("packages/core/dist/index.js", 'import "@/anything";');

    expect(run().stdout).toContain(" 1 files, 0 FAIL");
  });

  it.each([
    {
      name: "a repository without a source file",
      change: () => undefined,
      message: "no TypeScript or JavaScript file to check: run the check at the root",
    },
    {
      name: "a folder without settings",
      change: () => {
        rmSync(join(folder, "structure.config.json"));
      },
      message: "there is no structure.config.json here",
    },
    {
      name: "a symbolic link",
      change: () => {
        symlinkSync(join(folder, "packages/platform"), join(folder, "packages/core/linked"));
      },
      message: "packages/core/linked is a symbolic link",
    },
  ])("refuses $name instead of passing it", ({ change, message }) => {
    change();

    const { status, stderr } = run();

    expect(status).toBe(1);
    expect(stderr).toContain(message);
  });
});
