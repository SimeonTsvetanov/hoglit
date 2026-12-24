// Runs both commands in a copy of this repository, and then the checks on what they wrote. Only on that: the whole of
// `pnpm verify` takes too long for a unit test, so `pnpm test:scaffold` runs it, and on CI `pnpm test:recipes`.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { STORAGE_KIT } from "../../packages/platform/src/storage/test/kit.ts";
import { MODULE_FOLDERS } from "../shared/module-folders.ts";
import { copyRepository, type RepositoryCopy, succeed } from "../shared/repository-copy.ts";
import { draftEverything } from "./draft-everything.ts";
import { SOCKETS } from "./sockets.ts";

// The commands and the checks are programs of their own, and a busy computer starts them slowly.
vi.setConfig({ testTimeout: 180_000, hookTimeout: 180_000 });

describe("a draft of a module in every layer and of a piece for every socket", () => {
  let copy: RepositoryCopy;
  let written: readonly string[];
  /** Missing while there is no copy: a failed start then ends with its own message only. */
  let removeCopy: (() => void) | undefined;

  beforeAll(() => {
    copy = copyRepository();
    removeCopy = copy.remove;
    written = draftEverything(copy);
  });

  afterAll(() => {
    removeCopy?.();
  });

  it("passes lint", () => {
    const code = written.filter((path) => path.endsWith(".ts"));
    expect(succeed(copy.run("pnpm", "exec", "eslint", "--max-warnings", "0", ...code))).toBe("");
    succeed(copy.run("pnpm", "exec", "prettier", "--check", ...written));
  });

  it("passes the type check", () => {
    succeed(copy.run("pnpm", "typecheck"));
  });

  it("passes the kit of its socket and its own tests, and is counted as unfinished", () => {
    // The kit of the routes runs on the list of routes, and the check of the words on the list of modules.
    const tests = [
      ...written.filter((path) => path.endsWith(".test.ts")),
      "edge/test/routes.test.ts",
      "scripts/words/error-words.test.ts",
    ];
    const output = succeed(
      copy.run("pnpm", "exec", "vitest", "run", "--no-color", "--reporter=verbose", ...tests),
    );
    const drafts = Object.keys(MODULE_FOLDERS).length + SOCKETS.length;
    expect(output).toContain(`${String(drafts)} todo`);
    // A drafted body runs its kit itself, so a template that lost it would stay green.
    expect(output.match(/✓ .+ > the made-up body > /g)).toHaveLength(STORAGE_KIT.length);
  });

  it("passes the structure check", () => {
    succeed(copy.run("pnpm", "structure"));
  });

  it("passes the documentation check", () => {
    // Also what a draft adds to a document that is there: a full card has no room for the line of a new body.
    succeed(copy.run("pnpm", "docs:check"));
  });

  it("is built", () => {
    succeed(copy.run("pnpm", "build"));
  });

  it("is never written over", () => {
    const again = copy.run("pnpm", "new:module", "feature.made-up");
    expect(again.status).toBe(1);
    expect(again.output).toContain("feature.made-up has its folder already");
  });
});
