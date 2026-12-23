import { describe, expect, it } from "vitest";
import { shellPanes } from "../panes/index.ts";
import { findScreen, listScreens } from "./screen-list.ts";
import { featureWith } from "./test/feature-with.ts";

const load = () => Promise.resolve(() => null);
const other = () => Promise.resolve(() => null);
const library = featureWith("feature.library", {
  "main.shelf": load,
  "reader.selection": load,
  "app.opening": load,
});
const notes = featureWith("feature.notes", {
  "main.notes": load,
  "main.shelf": other,
  "main.a/b": load,
});
const MODULES = [shellPanes, library, notes];

describe("the screens of a list of modules", () => {
  it("are the slots with the name of a screen, in list order", () => {
    expect(listScreens(MODULES)).toEqual(["main.shelf", "main.notes", "main.shelf"]);
  });

  it("belong to the first module that has them", () => {
    expect(findScreen("main.shelf", MODULES)).toEqual({ of: library, load });
    expect(findScreen("main.notes", MODULES)).toEqual({ of: notes, load });
  });

  it("are not found under a name that no module has or that cannot stand in an address", () => {
    expect(findScreen("main.lost", MODULES)).toBeUndefined();
    expect(findScreen("main.a/b", MODULES)).toBeUndefined();
  });
});
