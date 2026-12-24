import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { MODULES } from "../../app/src/modules.ts";
import { moduleFolder } from "./module-folders.ts";

describe("moduleFolder", () => {
  it.each([
    ["feature.notes", "app/src/features/notes"],
    ["engine.pages", "packages/engines/src/pages"],
    ["engine.fb2", "packages/engines/src/formats/fb2"],
    ["feature.epub", "app/src/features/epub"],
  ] as const)("finds %s in %s", (id, folder) => {
    expect(moduleFolder(id)).toBe(folder);
  });

  it("knows the place of every module of the app, so no book format is missing in its list", () => {
    const lost = MODULES.filter(({ id }) => !existsSync(`${moduleFolder(id)}/module.ts`));
    expect(lost.map(({ id }) => id)).toEqual([]);
  });

  it("keeps nothing among the book formats that opens no book", () => {
    const formats = MODULES.filter(({ id }) => moduleFolder(id).includes("/formats/"));
    const opening = MODULES.filter((module) => "opens" in module);
    expect(formats).toEqual(opening);
  });
});
