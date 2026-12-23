// The sentences of a card that follow from the module plan and the layer.
import type { ModuleId } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { splitModuleId } from "../shared/module-folders.ts";
import { writeCard } from "./module-card.ts";
import { LAYER_RULES } from "./module-layers.ts";
import type { PlannedModule } from "./module-plan.ts";
import { plannedModule } from "./test/planned-module.ts";

/** Writes the card of a planned module and returns its sections: heading → text on one line. */
function sectionsOf(id: ModuleId, own?: Partial<PlannedModule>): Readonly<Record<string, string>> {
  const card = writeCard(plannedModule(id, own), LAYER_RULES[splitModuleId(id).layer]);
  const [title, ...sections] = card.split("\n## ");
  expect(title?.trim()).toBe(`# ${id}`);
  return Object.fromEntries(
    sections.map((section) => {
      const [heading = "", ...lines] = section.trim().split("\n");
      return [heading, lines.join(" ")];
    }),
  );
}

describe("a card", () => {
  it.each([
    [
      "core.notes",
      "`@app/core/notes`, which is `index.ts`. - `coreNotes`: the manifest.",
      "Delete this folder and its door `./notes` in `packages/core/package.json`.",
    ],
    [
      "platform.notes",
      "`@app/platform/notes`, which is `index.ts`. - `platformNotes`: the manifest.",
      "Delete this folder, its door `./notes` in `packages/platform/package.json` and its two lines in `app/src/modules.ts`.",
    ],
    [
      "engine.notes",
      "`@app/engines/notes`, which is `index.ts`. - `engineNotes`: the manifest.",
      "Delete this folder, its door `./notes` in `packages/engines/package.json` and its two lines in `app/src/modules.ts`.",
    ],
    [
      "shell.notes",
      "`app/src/shell/notes/index.ts`. - `shellNotes`: the manifest.",
      "Delete this folder and its two lines in `app/src/modules.ts`.",
    ],
    [
      "feature.notes",
      "`app/src/features/notes/index.ts`. - `featureNotes`: the manifest.",
      "Delete this folder and its two lines in `app/src/modules.ts`.",
    ],
    [
      "edge.notes",
      "`edge/src/notes/index.ts`. - `edgeNotes`: the manifest.",
      "Delete this folder and the folder `edge/test/notes`.",
    ],
  ] as const)("of %s has the seven headings, its door and its removal", (id, door, removal) => {
    const sections = sectionsOf(id);
    expect(Object.keys(sections)).toEqual([
      "What it is for",
      "Its door",
      "Hears and sends",
      "Data it owns",
      "Switches",
      "How to extend it",
      "How to remove it",
    ]);
    expect(sections["Its door"]).toBe(door);
    expect(sections["How to remove it"]).toBe(
      `${removal} What else goes, and what stays: \`docs/STACK.md\`, "The removal test".`,
    );
  });

  it("begins with what the module plan says about the module", () => {
    expect(sectionsOf("feature.notes")["What it is for"]).toBe(
      "Does something. TODO(feature.notes): say in two or three sentences what the module is for, and what it leaves " +
        "to others.",
    );
  });

  it.each([
    ["core.notes", {}, "Nothing: the event bus does not reach this layer."],
    ["shell.notes", {}, "Nothing."],
    [
      "shell.notes",
      { emits: ["note.changed"], hears: ["book.added", "book.removed"] },
      "Nothing yet. TODO(shell.notes): the module plan says that this module sends `note.changed` and hears " +
        "`book.added`, `book.removed`.",
    ],
    [
      "shell.notes",
      { hears: ["book.added", "note.changed from wave 3"] },
      "Nothing yet. TODO(shell.notes): the module plan says that this module hears `book.added`, `note.changed` from " +
        "wave 3.",
    ],
  ] as const)("of %s with the events %j", (id, events, text) => {
    expect(sectionsOf(id, events)["Hears and sends"]).toBe(text);
  });

  const NEVER = "Switch: none, the module plan says that it cannot be switched off.";
  const NOTICES = "When it is off, the reader notices: No notes.";
  it.each([
    ["core.notes", {}, "None: a rule of the core is always there."],
    ["shell.notes", {}, NEVER],
    ["feature.notes", { tier: "free" }, `Free. ${NEVER}`],
    [
      "feature.notes",
      { tier: "mixed", off: "No notes" },
      "Free, with a Pro part: its row in `core.entitlements`. Switch: release (TODO(feature.notes): choose, as in " +
        `\`module.ts\`). ${NOTICES}`,
    ],
    [
      "feature.notes",
      { tier: "pro", off: "No notes." },
      `Pro: its row in \`core.entitlements\`. Switch: release (TODO(feature.notes): choose, as in \`module.ts\`). ${
        NOTICES
      }`,
    ],
    [
      "edge.notes",
      { off: "No notes" },
      `Switch: build (TODO(edge.notes): choose, as in \`module.ts\`). ${NOTICES}`,
    ],
  ] as const)("of %s with %j says what it costs and how it is switched off", (id, own, text) => {
    expect(sectionsOf(id, own)["Switches"]).toBe(text);
  });
});
