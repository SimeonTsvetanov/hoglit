import { expect, it } from "vitest";
import { CHECKS } from "./checks.ts";
import { describeAttempt, describeNeeded } from "./report.ts";

const REMOVAL = {
  deleted: ["app/src/features/notes"],
  changed: [{ path: "app/src/modules.ts", text: "", loses: "its line" }],
};

it("says what was removed, what passed and how long it took", () => {
  const attempt = { removal: REMOVAL, failed: undefined, seconds: 41 };
  expect(describeAttempt("feature.notes", attempt)).toEqual({
    text: [
      "feature.notes",
      "  deleted  app/src/features/notes",
      "  changed  app/src/modules.ts loses its line",
      "  PASS     type check, build, unit tests, screens in the browser (41 s)",
      "\n",
    ].join("\n"),
    isRed: false,
  });
});

it.each(CHECKS)("says after a failed $name what the command said and what to do", (check) => {
  const failed = { check, output: "a.ts: wrong\n" };
  const { text, isRed } = describeAttempt("feature.notes", {
    removal: REMOVAL,
    failed,
    seconds: 3,
  });
  expect(isRed).toBe(true);
  expect(text).toContain(`  FAIL     ${check.name}`);
  expect(text.includes("did not run")).toBe(check !== CHECKS.at(-1)); // because after the last one there is none
  const nextStep = check.nextStep("feature.notes");
  expect(nextStep).toContain("feature.notes");
  expect(text).toContain(`  $ ${check.command.join(" ")}\n  a.ts: wrong\n  Next: ${nextStep}\n`);
  expect(text).toContain("`pnpm test:removal feature.notes`");
});

it("names the modules that would have to go first, and is not red", () => {
  const neededBy = { switchable: ["feature.readaloud", "feature.voices"], neverOff: [] };
  expect(describeNeeded("engine.speech", neededBy)).toEqual({
    text:
      "engine.speech\n  SKIP     cannot be removed alone. Named in the needs of: feature.readaloud, feature.voices. " +
      "Not tried.\n\n",
    isRed: false,
  });
});

it("is red when modules that are never off need one that can be off, and says which manifest to change", () => {
  const neededBy = {
    switchable: ["feature.readaloud"],
    neverOff: ["feature.reader", "feature.library"],
  };
  expect(describeNeeded("engine.speech", neededBy)).toEqual({
    text:
      "engine.speech\n" +
      "  FAIL     needed by modules that can never be off: feature.reader, feature.library. So engine.speech can never be " +
      "off either:\n" +
      '           write "never" in the switchedOff of engine.speech, or take engine.speech out of their needs.\n\n',
    isRed: true,
  });
});
