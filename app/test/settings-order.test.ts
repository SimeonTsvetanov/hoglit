// The order of the sections in Settings, which is the order of MODULES. No module can test it itself: none knows the others.
import { expect, it } from "vitest";
import { MODULES } from "../src/modules.ts";

it("Settings end with the way to the privacy page: what can be set comes before what is read", () => {
  const last = MODULES.findLast((module) => "settings" in module);
  expect(
    last?.id,
    "`pnpm new:module` adds a feature behind featureHelp. Move its line in app/src/modules.ts above the comment there.",
  ).toBe("feature.help");
});
