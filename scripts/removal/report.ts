// What the removal test says about each module.
import type { ModuleId } from "@app/core/contracts";
import type { ExpectedFailure } from "../shared/expected-failure.ts";
import { CHECKS } from "./checks.ts";
import type { NeededBy } from "./choose-modules.ts";
import type { Attempt } from "./try-without.ts";

/** What one module comes to. */
export interface Verdict {
  readonly text: string;
  /** Says whether something has to be repaired. */
  readonly isRed: boolean;
}

/** Describes one attempt: what was removed, and what worked or failed without it. */
export function describeAttempt(id: ModuleId, { removal, failed, seconds }: Attempt): Verdict {
  const lines = [
    ...removal.deleted.map((path) => `deleted  ${path}`),
    ...removal.changed.map(({ path, loses }) => `changed  ${path} loses ${loses}`),
  ];
  if (failed === undefined) {
    const passed = CHECKS.map(({ name }) => name).join(", ");
    return pass(id, [...lines, `PASS     ${passed} (${String(seconds)} s)`]);
  }
  const { check, output } = failed;
  const rest = check === CHECKS.at(-1) ? "" : "; the checks after it did not run";
  return fail(id, [
    ...lines,
    `FAIL     ${check.name}${rest} (${String(seconds)} s)`,
    `$ ${check.command.join(" ")}`,
    ...output.trim().split("\n"),
    `Next: ${check.nextStep(id)}`,
    `Then run \`pnpm test:removal ${id}\`. When \`pnpm verify\` is red with the module too, begin there.`,
  ]);
}

/** Describes a module that could not be tried: a part of it was not found, or the copy could not be made. */
export function describeRefusal(id: ModuleId, { message }: ExpectedFailure): Verdict {
  return fail(id, `FAIL     not tried. ${message}`.split("\n"));
}

/** Describes a module that was not tried, because others name it in their `needs`. */
export function describeNeeded(id: ModuleId, { switchable, neverOff }: NeededBy): Verdict {
  if (neverOff.length > 0) {
    return fail(id, [
      `FAIL     needed by modules that can never be off: ${neverOff.join(", ")}. So ${id} can never be off either:`,
      `         write "never" in the switchedOff of ${id}, or take ${id} out of their needs.`,
    ]);
  }
  return pass(id, [
    `SKIP     cannot be removed alone. Named in the needs of: ${switchable.join(", ")}. Not tried.`,
  ]);
}

function pass(id: ModuleId, lines: readonly string[]): Verdict {
  return { text: writeBlock(id, lines), isRed: false };
}

function fail(id: ModuleId, lines: readonly string[]): Verdict {
  return { text: writeBlock(id, lines), isRed: true };
}

function writeBlock(id: ModuleId, lines: readonly string[]): string {
  return [id, ...lines.map((line) => `  ${line}`), "", ""].join("\n");
}
