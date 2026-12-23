// Runs the real command on a made-up library in a temporary folder.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { COPIED_LIBRARIES } from "../shared/copied-library.ts";
import { gitIdOf } from "./library-files.ts";

const COMMAND = fileURLToPath(new URL("main.ts", import.meta.url));

describe("pnpm copied:write", () => {
  let root: string;
  let vendor: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "copied-libraries-"));
    vendor = join(root, COPIED_LIBRARIES);
  });

  afterEach(() => {
    rmSync(root, { recursive: true });
  });

  function write(path: string, text: string): void {
    mkdirSync(dirname(join(vendor, path)), { recursive: true });
    writeFileSync(join(vendor, path), text);
  }

  function run(): { status: number | null; stderr: string } {
    return spawnSync(process.execPath, [COMMAND], { cwd: root, encoding: "utf8" });
  }

  it("writes the used files of each library, also into a folder that is not there yet", () => {
    const originals = { "original/ui/a.js": gitIdOf("a\n") };
    write("pen/original/ui/a.js", "a\n");
    write("pen/CHANGES.md", "## ui/a.js\n### louder\n```diff\n-a\n+A\n```\n");
    write(
      "pen/source.json",
      JSON.stringify({ name: "pen", version: "c0de", license: "MIT", originals }),
    );

    expect(run()).toMatchObject({ status: 0, stderr: "" });
    expect(readFileSync(join(vendor, "pen/ui/a.js"), "utf8")).toMatch(/LICENSE\nA\n$/);
  });

  it("takes only a folder for a library, not a file that lies beside them", () => {
    write("README.md", "What lies here.");

    expect(run()).toMatchObject({ status: 0, stderr: "" });
    expect(readdirSync(vendor)).toEqual(["README.md"]);
  });

  it("stops with a sentence when a library is not what it says", () => {
    write("pen/LICENSE", "The licence");

    expect(run()).toMatchObject({
      status: 1,
      stderr:
        "there is no source.json in the folder of the copied library: bring it back from git\n",
    });
  });
});
