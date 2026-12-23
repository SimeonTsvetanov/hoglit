// Runs the real command on made-up packages. It works on a copy in a temporary folder, because the command finds
// docs/LICENCES.md from its own place: so no test can write into the repository's document.
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

/** What the command is made of: its own folder, and the one it shares with other commands. */
const FOLDERS = ["licences", "shared"];
const SCRIPTS = fileURLToPath(new URL("..", import.meta.url));

describe("the licence check", () => {
  let root: string;
  let document: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "licences-"));
    document = join(root, "docs/LICENCES.md");
    mkdirSync(join(root, "docs"));
    for (const folder of FOLDERS) {
      cpSync(join(SCRIPTS, folder), join(root, "scripts", folder), { recursive: true });
    }
    writeFileSync(join(root, "package.json"), '{"type":"module"}');
  });

  afterEach(() => {
    rmSync(root, { recursive: true });
  });

  /** Makes a package and returns pnpm's list with only this package in it. */
  function listOne(name: string, licence: string): string {
    const folder = join(root, name);
    mkdirSync(folder);
    writeFileSync(join(folder, "package.json"), JSON.stringify({ name, version: "1.0.0" }));
    return JSON.stringify({ [licence]: [{ paths: [folder] }] });
  }

  function run(argument: string, input: string): { status: number | null; stderr: string } {
    const command = join(root, "scripts/licences/main.ts");
    return spawnSync(process.execPath, [command, argument], { input, encoding: "utf8" });
  }

  it("writes the document, and then finds it up to date", () => {
    const list = listOne("made-up", "MIT");

    expect(run("--write", list).status).toBe(0);
    expect(readFileSync(document, "utf8")).toContain("| made-up | 1.0.0 | MIT |");
    expect(run("--check", list).status).toBe(0);
  });

  it("reads the copied libraries too, which pnpm does not know", () => {
    const folder = join(root, "packages/engines/src/vendor/pen");
    const source = { name: "pen", version: "c0de", license: "GPL-3.0", originals: { a: "b" } };
    mkdirSync(folder, { recursive: true });
    writeFileSync(join(folder, "source.json"), JSON.stringify(source));

    expect(run("--shipped", "{}").stderr).toContain("pen c0de: GPL-3.0");
    writeFileSync(join(folder, "source.json"), JSON.stringify({ ...source, license: "MIT" }));
    expect(run("--write", listOne("made-up", "MIT")).status).toBe(0);
    expect(readFileSync(document, "utf8")).toContain("| pen | c0de | MIT |");
    rmSync(join(folder, "source.json"));
    expect(run("--check", "{}").stderr).toContain(
      "there is no packages/engines/src/vendor/pen/source.json: write it like",
    );
  });

  it("fails on a stale document, names the command that repairs it and leaves the file alone", () => {
    writeFileSync(document, "old");
    const { status, stderr } = run("--check", listOne("made-up", "MIT"));

    expect(status).toBe(1);
    expect(stderr).toContain("pnpm licences:write");
    expect(readFileSync(document, "utf8")).toBe("old");
  });

  it("mentions an installed exception without failing", () => {
    const { status, stderr } = run("--write", listOne("minimatch", "BlueOak-1.0.0"));

    expect(status).toBe(0);
    expect(stderr).toContain("minimatch 1.0.0: BlueOak-1.0.0");
  });

  it("fails when an exception ships to the reader", () => {
    const { status, stderr } = run("--shipped", listOne("minimatch", "BlueOak-1.0.0"));

    expect(status).toBe(1);
    expect(stderr).toContain("ships to the reader");
  });

  it("is content when nothing ships", () => {
    expect(run("--shipped", "{}").status).toBe(0);
  });

  it.each([
    { name: "a refused licence", argument: "--check", list: () => listOne("made-up", "GPL-3.0") },
    { name: "no list from pnpm", argument: "--check", list: () => "" },
    {
      name: "a folder that is gone",
      argument: "--check",
      list: () => '{"MIT":[{"paths":["/-"]}]}',
    },
    { name: "a wrong argument", argument: "--chekc", list: () => "{}" },
  ])("ends with a sentence, not a stack trace, on $name", ({ argument, list }) => {
    const { status, stderr } = run(argument, list());

    expect(status).toBe(1);
    expect(stderr).toMatch(/pnpm|Moni/);
    expect(stderr).not.toContain("    at ");
  });

  it("keeps the stack trace of an error nobody foresaw", () => {
    mkdirSync(document); // a folder where the file belongs: reading it fails, and no sentence of ours covers that
    const { status, stderr } = run("--check", listOne("made-up", "MIT"));

    expect(status).toBe(1);
    expect(stderr).toContain("EISDIR");
    expect(stderr).toContain("    at ");
  });
});
