// Runs the real command on a small repository on disk.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { RULES } from "./rules.ts";
import { FILES, NOTES } from "./test/made-up-documentation.ts";

const COMMAND = fileURLToPath(new URL("main.ts", import.meta.url));

describe("the documentation check", () => {
  let folder: string;

  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), "docs-check-"));
    for (const [path, text] of Object.entries(FILES)) write(path, text);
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
    const { status, stdout } = run();

    expect(status).toBe(0);
    expect(stdout).toContain("PASS  module cards\n");
    expect(stdout).toMatch(
      new RegExp(`docs:check: ${String(RULES.length)} rules, \\d+ files, 0 FAIL`),
    );
  });

  it("fails and prints the line that says what to repair", () => {
    rmSync(join(folder, NOTES, "README.md"));
    const { status, stdout } = run();

    expect(status).toBe(1);
    expect(stdout).toContain(`FAIL  module cards — ${NOTES}/README.md is missing. Write`);
  });

  it("knows files whose text it does not read, and reads the comments of settings", () => {
    write("docs/picture.png", "");
    write(".github/workflows/ci.yml", "# See `docs/picture.png`,\n# and docs/picture.html.");
    write("edge/wrangler.jsonc", "{} // See gone.md.");
    write("edge/migrations/0001.sql", "-- See gone.md.");

    expect(run().stdout.match(/^FAIL .*$/gm)).toEqual([
      expect.stringContaining(".github/workflows/ci.yml:2 names docs/picture.html"),
      expect.stringContaining("edge/migrations/0001.sql:1 names gone.md"),
      expect.stringContaining("edge/wrangler.jsonc:1 names gone.md"),
    ]);
  });

  it.each(["docs/PLAN.md", "docs/DECISIONS.md"])("refuses a repository without %s", (path) => {
    rmSync(join(folder, path));
    const { status, stderr } = run();

    expect(status).toBe(1);
    expect(stderr).toBe(
      `there is no ${path}, which other files cite: bring it back from git, or change its name in ` +
        "scripts/docs-check/documentation.ts\n",
    );
  });
});
