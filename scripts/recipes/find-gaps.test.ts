import type { ModuleId } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { findGaps, type GapCheck } from "./find-gaps.ts";
import type { Recipe } from "./read-recipes.ts";

const PLAN = `
| To add… | Socket |
|---|---|
| a look (day, evening) | token file |
| a voice | \`SpeechProvider\` |

After the table.`;

const later = (...rows: readonly string[]): string =>
  ["## What comes later", "", "| Socket | Comes with | Wave |", "|---|---|---|", ...rows, ""].join(
    "\n",
  );

const recipe = (name: string, command = "pnpm build"): Recipe => ({
  name,
  steps: [[{ command }]],
  proof: [],
  forgotten: [],
  needsHand: false,
});

/** Looks for gaps where there are none, but for what a test changes. */
const gapsWith = (own: Partial<GapCheck> = {}): readonly string[] =>
  findGaps({
    plan: PLAN,
    document: later("| A voice | `engine.speech` | 3 |"),
    recipes: [recipe("A look")],
    commandSockets: [],
    modules: [{ id: "engine.speech", wave: 3 }],
    isBuilt: () => false,
    ...own,
  });

describe("the sockets of the plan", () => {
  it("each have a recipe, or a line that says when they come", () => {
    expect(gapsWith()).toEqual([]);
  });

  it.each<[string, Partial<GapCheck>, string]>([
    ["nobody explains", { recipes: [] }, 'lists "A look", and docs/EXTENDING.md does not'],
    [
      "exists by now",
      { isBuilt: (id: ModuleId) => id === "engine.speech" },
      "engine.speech is built, so the socket exists. Write its recipe",
    ],
    [
      "has its recipe and is still promised",
      { recipes: [recipe("A look"), recipe("A voice")] },
      "it has its recipe already. Remove the line",
    ],
    [
      "comes in another wave",
      { modules: [{ id: "engine.speech", wave: 4 }] },
      "has engine.speech in wave 4",
    ],
    ["comes with nothing we know", { modules: [] }, "the module plan has no engine.speech"],
    [
      "the plan does not have",
      { plan: PLAN.replace("| a voice | `SpeechProvider` |\n", "") },
      "docs/PLAN.md §4 has no such row",
    ],
    [
      "the plan does not have, although its recipe is there",
      { recipes: [recipe("A look"), recipe("A module")] },
      'has the recipe "A module", and docs/PLAN.md §4 has no such row',
    ],
    ["only the command knows", { commandSockets: ["storage-step"] }, "pnpm new:piece storage-step"],
    ["cannot be read any more", { plan: "" }, 'has no table "To add…" any more'],
  ])("name one that %s", (_, own, problem) => {
    expect(gapsWith(own)).toEqual([expect.stringContaining(problem)]);
  });

  it.each([
    ["pnpm new:piece storage-step add-word", 0],
    ["pnpm new:piece storage-step2 add-word", 1],
    ["echo pnpm new:piece storage-step add-word", 1],
  ])("are used with their command and with no other: %s", (command, gaps) => {
    const recipes = [recipe("A look", command)];
    expect(gapsWith({ recipes, commandSockets: ["storage-step"] })).toHaveLength(gaps);
  });
});
