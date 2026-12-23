// What has to work after a module is gone. The cheapest check comes first, and the first one that fails ends the test
// of a module: the checks after it would trip over the same line.
import type { ModuleId } from "@app/core/contracts";
import { moduleFolder } from "../shared/module-folders.ts";
import type { RepositoryCopy } from "../shared/repository-copy.ts";

/** One check, as anyone can type it at the root of the repository. */
export interface Check {
  /** What it is called in the report. */
  readonly name: string;
  readonly command: readonly [string, ...string[]];
  /** What to do when it fails without the module. */
  readonly nextStep: (id: ModuleId) => string;
}

/** A check that failed, with everything the command said. */
export interface FailedCheck {
  readonly check: Check;
  readonly output: string;
}

/** The checks, in the order in which they run. */
export const CHECKS: readonly Check[] = [
  {
    name: "type check",
    // `pnpm typecheck`, but without the packages above a broken one: they would hide its lines among dozens of theirs.
    command: ["pnpm", "exec", "tsc", "-b", "--stopBuildOnErrors"],
    nextStep: (id) =>
      `the files named above use ${id} directly. Let them reach it through a slot, an event or a stored record. What ` +
      `is there only for ${id} moves into ${moduleFolder(id)}; a browser test of it is called ${id}.spec.ts.`,
  },
  {
    name: "build",
    command: ["pnpm", "build"],
    nextStep: (id) =>
      `the build looks for a file of ${id}. Move what others need of it into a module that is always there.`,
  },
  {
    name: "unit tests",
    command: ["pnpm", "test"],
    nextStep: (id) =>
      `a test outside ${moduleFolder(id)} counts on ${id}. Move it there, or let it use a made-up module.`,
  },
  {
    name: "screens in the browser",
    command: ["pnpm", "exec", "playwright", "test", "--config", "scripts/removal"],
    nextStep: (id) =>
      `the app is built without ${id}, but it does not start, or the screen named above does not open. Look in app/src ` +
      `for ${id}, or a screen of it, written as a text.`,
  },
];

/** Runs the checks in a copy, up to the first that fails, and returns that one. */
export function runChecks(
  { run }: Pick<RepositoryCopy, "run">,
  checks: readonly Check[] = CHECKS,
): FailedCheck | undefined {
  for (const check of checks) {
    const { status, output } = run(...check.command);
    if (status !== 0) return { check, output };
  }
  return undefined;
}
