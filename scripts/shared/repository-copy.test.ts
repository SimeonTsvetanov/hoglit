// What goes into a copy, what a failed one leaves behind, and what is known of a command that ran in one.
// scaffold/commands.test.ts makes a whole one, of this repository: installing a made-up one would ask the network which
// pnpm to use, because only ours is pinned.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ExpectedFailure } from "./expected-failure.ts";
import { copyRepository, listFiles, runIn, succeed } from "./repository-copy.ts";

describe("the copy of a repository", () => {
  let folder: string;
  let root: string;

  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), "copy-test-"));
    root = join(folder, "repository");
    mkdirSync(root);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    rmSync(folder, { recursive: true });
  });

  it("has the files that are there, although Git still lists one that was deleted", () => {
    writeFileSync(join(root, "kept.ts"), "");
    writeFileSync(join(root, "deleted.ts"), "");
    spawnSync("git", ["init"], { cwd: root });
    spawnSync("git", ["add", "deleted.ts"], { cwd: root });
    rmSync(join(root, "deleted.ts"));
    expect(listFiles(root)).toEqual(["kept.ts"]);
  });

  it("never touches the repository whose hook or rebase started it", () => {
    const real = join(folder, "real");
    mkdirSync(real);
    for (const place of [real, root]) runIn(place, "git", ["init"]);
    writeFileSync(join(root, "made.ts"), "");
    vi.stubEnv("GIT_DIR", join(real, ".git")); // what Git sets for a hook
    runIn(root, "git", ["add", "--all"]);
    expect(runIn(real, "git", ["ls-files"]).output).toBe("");
    expect(runIn(root, "git", ["ls-files"]).output).toBe("made.ts\n");
  });

  it("leaves nothing behind when it cannot be made", () => {
    const copies = join(folder, "copies");
    mkdirSync(copies);
    vi.stubEnv("TMPDIR", copies); // where `tmpdir` looks from now on, so that a copy left behind is seen
    expect(() => copyRepository(root)).toThrow("`git ls-files");
    expect(readdirSync(copies)).toEqual([]);
  });

  it("hides from a command that a test has started it, or a build would not be the one that ships", () => {
    expect(process.env["NODE_ENV"]).toBe("test");
    const { output } = runIn(folder, process.execPath, ["-p", "process.env.NODE_ENV"]);
    expect(output).toBe("undefined\n");
  });

  it("keeps everything a command prints, also more than the 1 MB that Node allows by itself", () => {
    const code = "process.stdout.write('x'.repeat(1_500_000))";
    const { status, output } = runIn(folder, process.execPath, ["-e", code]);
    expect([status, output.length]).toEqual([0, 1_500_000]);
  });
});

describe("succeed", () => {
  it("returns the output of a command that worked", () => {
    expect(succeed({ command: "pnpm build", status: 0, output: "built" })).toBe("built");
  });

  it.each([
    [1, "ended with 1"],
    [null, "did not run to its end"],
  ])("names a command with the status %s, what it said and what to do", (status, end) => {
    const failed = (): string => succeed({ command: "pnpm build", status, output: "a.ts: wrong" });
    expect(failed).toThrow(ExpectedFailure);
    expect(failed).toThrow(
      `\`pnpm build\` ${end}. Repair what it says here, then try again:\na.ts: wrong`,
    );
  });
});
