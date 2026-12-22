// Runs the real command on made-up packages. Only with --check, which never writes a file.
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const COMMAND = fileURLToPath(new URL("main.ts", import.meta.url));

describe("the licence check", () => {
  let folder: string;

  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), "licences-"));
    writeFileSync(join(folder, "package.json"), '{"name":"made-up","version":"1.0.0"}');
  });

  afterEach(() => {
    rmSync(folder, { recursive: true });
  });

  function run(argument: string, input: string): { status: number | null; stderr: string } {
    return spawnSync(process.execPath, [COMMAND, argument], { input, encoding: "utf8" });
  }

  it("fails on a licence nobody approved and names the package", () => {
    const { status, stderr } = run("--check", JSON.stringify({ "GPL-3.0": [{ paths: [folder] }] }));

    expect(status).toBe(1);
    expect(stderr).toContain("made-up 1.0.0: GPL-3.0");
  });

  it("fails on a stale document and names the command that repairs it", () => {
    const { status, stderr } = run("--check", JSON.stringify({ MIT: [{ paths: [folder] }] }));

    expect(status).toBe(1);
    expect(stderr).toContain("pnpm licences:write");
  });

  it("fails when pnpm printed nothing", () => {
    expect(run("--check", "").status).toBe(1);
  });

  it("fails when it is not told what to do", () => {
    expect(run("", "{}").stderr).toContain("--check or --write");
  });
});
