// The page about all stored data names for each kind its owner and the task that adds it. A builder stays inside the
// "Files" of his task, so a folder that is missing there would lead him to describe the kind in the wrong module.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { ModuleId } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { moduleFolder } from "../../scripts/shared/module-folders.ts";
import { readRecordsPage } from "./stored-records-page.ts";

const read = (path: string): string =>
  readFileSync(fileURLToPath(new URL(`../../docs/${path}`, import.meta.url)), "utf8");

const page = read("adr/001-what-a-reader-keeps.md");
const plan = read("WAVE-1.md");

/** The kind, its owner and its task, from one row of the list of records. */
const RECORD_ROW = /^\| `(\w+)` \| \**(?:state|fact)\** \| [^|]+ \| `([^`|]+)`, (W1-\d+) \|/gm;
const ROWS = [...page.matchAll(RECORD_ROW)].map(([, kind = "", owner = "", task = ""]) => ({
  kind,
  // because the folder of a module that does not exist is in no task, so a wrong name fails below
  owner: owner as ModuleId,
  task,
}));

/** Returns the line of a task in WAVE-1.md that says which files it may change. */
function filesOf(task: string): string {
  const [, rest = ""] = plan.split(`\n### ${task} · `);
  const [block = ""] = rest.split("\n### ");
  return /^- Files: .*$/m.exec(block)?.[0] ?? "";
}

describe("the task that adds a kind", () => {
  it("is named for every kind of the page", () => {
    const kinds = readRecordsPage(page).samples.map(({ kind }) => kind);
    // Only the first wave had tasks with files of their own.
    const later = [...page.matchAll(/^\| `(\w+)` .*, wave \d \|/gm)].map(([, kind]) => kind);
    expect([...ROWS.map(({ kind }) => kind), ...later].toSorted()).toEqual(kinds.toSorted());
  });

  it.each(ROWS)("$task may describe $kind in $owner and write its storage step", (row) => {
    const files = filesOf(row.task);
    expect(files).toContain(`\`${moduleFolder(row.owner)}/*\``);
    expect(files).toMatch(/`packages\/platform\/src\/storage\/(?:steps\/)?\*`/);
  });
});
