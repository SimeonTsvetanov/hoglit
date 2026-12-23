import { EVENTS, type EventName, type Wave } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import type { Layer } from "../structure/config.ts";
import type { ModuleRow } from "./module-row.ts";
import { findListProblems, type PlanToCheck } from "./module-rules.ts";
import type { PlannedListener } from "./planned-listener.ts";
import { planModule } from "./test/made-up-modules.ts";

const LAYERS: readonly Layer[] = [
  { name: "core", path: "packages/core", mayImport: [] },
  { name: "platform", path: "packages/platform", mayImport: ["core"] },
  { name: "shell", path: "app/src/shell", mayImport: ["core", "platform"] },
  { name: "feature", path: "app/src/features", mayImport: ["core", "platform", "shell"] },
  { name: "edge", path: "edge", mayImport: ["core"] },
];
const ALL_EVENTS = Object.keys(EVENTS) as EventName[]; // because Object.keys forgets which keys the object has
/** Keeps every rule: sends and hears every event, and uses the one module below it. */
const GOOD: readonly ModuleRow[] = [
  planModule("core.text"),
  planModule("feature.reader", { needs: ["core.text"], emits: ALL_EVENTS, hears: ALL_EVENTS }),
];

/** Checks a plan of which no wave is finished, unless the test says otherwise. */
const findProblems = (plan: Partial<PlanToCheck>): readonly string[] =>
  findListProblems({ modules: GOOD, layers: LAYERS, finishedWaves: 0, ...plan });

const problemsWith = (...more: readonly ModuleRow[]): readonly string[] =>
  findProblems({ modules: [...GOOD, ...more] });

describe("findListProblems", () => {
  it("is content with a list that keeps every rule", () => {
    expect(problemsWith()).toEqual([]);
  });

  it.each([
    { from: "feature.notes", to: "feature.reader", reason: "feature may not use feature" },
    { from: "edge.relay", to: "edge.profile", reason: "edge may not use edge" },
    { from: "shell.look", to: "feature.reader", reason: "shell may not use feature" },
  ] as const)("refuses that $from needs $to", ({ from, to, reason }) => {
    const needed = to === "feature.reader" ? [] : [planModule(to)];

    expect(problemsWith(planModule(from, { needs: [to] }), ...needed)).toEqual([
      expect.stringContaining(`${from} needs ${to}, but ${reason}`),
    ]);
  });

  it("looks at every need, not only at the first", () => {
    const needs = ["core.text", "feature.reader", "engine.mark"] as const;

    expect(problemsWith(planModule("feature.notes", { needs }))).toEqual([
      expect.stringContaining("feature.notes needs feature.reader, but"),
      expect.stringContaining("feature.notes needs engine.mark, which is not in the list"),
    ]);
  });

  it.each([
    {
      id: "core.sync",
      wayOut: "take what it gives as an argument, or move the shared part into core",
    },
    {
      id: "edge.relay",
      wayOut: "take what it gives as an argument, or move the shared part into core",
    },
    { id: "platform.net", wayOut: "send an event, or move the shared part down" },
  ] as const)("tells $id a way out that its layer has", ({ id, wayOut }) => {
    const user = planModule("shell.look", { needs: id === "edge.relay" ? [] : [id] });

    expect(problemsWith(planModule(id, { needs: ["feature.reader"] }), user)).toContainEqual(
      expect.stringContaining(`may not use feature: ${wayOut}.`),
    );
  });

  it("lets a module use its neighbour in the other layers", () => {
    const look = planModule("shell.look", { needs: ["shell.daylight"] });

    expect(problemsWith(look, planModule("shell.daylight"))).toEqual([]);
  });

  it("reports a need that is in no list", () => {
    expect(problemsWith(planModule("feature.notes", { needs: ["engine.mark"] }))).toEqual([
      expect.stringContaining("feature.notes needs engine.mark, which is not in the list"),
    ]);
  });

  it("reports a need that is built in a later wave", () => {
    const later = planModule("shell.look", { wave: 2 });

    expect(problemsWith(planModule("feature.notes", { needs: ["shell.look"] }), later)).toEqual([
      expect.stringContaining(
        "feature.notes (wave 1) needs shell.look, which is built later (wave 2)",
      ),
    ]);
  });

  it("reports modules that need each other", () => {
    const look = planModule("shell.look", { needs: ["shell.words"] });

    expect(problemsWith(look, planModule("shell.words", { needs: ["shell.look"] }))).toEqual([
      expect.stringContaining(
        "shell.look → shell.words → shell.look: these modules need each other",
      ),
    ]);
  });

  it("reports a module below the shell that nobody uses, but not the two that stand alone", () => {
    const alone = [planModule("platform.ads"), planModule("platform.analytics")];

    expect(problemsWith(planModule("core.sync"), planModule("platform.net"), ...alone)).toEqual([
      expect.stringContaining("core.sync is used by nobody"),
      expect.stringContaining("platform.net is used by nobody"),
    ]);
  });

  it("reports an event without a sender or without a listener", () => {
    const quiet = GOOD.map((module) => ({
      ...module,
      emits: module.emits.filter((name) => name !== "pro.changed"),
      hears: module.hears.filter((name) => name !== "look.changed"),
    }));

    expect(findProblems({ modules: quiet })).toEqual([
      expect.stringContaining("nobody sends pro.changed"),
      expect.stringContaining("nobody hears look.changed"),
    ]);
  });

  it("asks only for a sender when nobody sends an event that a line hears with a wave mark", () => {
    const silent = GOOD.map((module) => ({
      ...module,
      emits: module.emits.filter((name) => name !== "note.changed"),
    }));
    const recorder = planModule("shell.recorder", { hears: ["note.changed from wave 3"] });

    expect(findProblems({ modules: [...silent, recorder] })).toEqual([
      expect.stringContaining("nobody sends note.changed"),
    ]);
  });

  describe("with a listener whose first sender comes in wave 3, and another sender in wave 5", () => {
    const findMarkProblems = (
      listener: PlannedListener,
      { wave = 1, finishedWaves = 0 }: { wave?: Wave; finishedWaves?: number } = {},
    ): readonly string[] => {
      const otherEvents = ALL_EVENTS.filter((name) => name !== "note.changed");
      const modules = [
        planModule("feature.reader", { emits: otherEvents, hears: otherEvents }),
        planModule("feature.lending", { wave: 5, emits: ["note.changed"] }),
        planModule("feature.notes", { wave: 3, emits: ["note.changed"] }),
        planModule("shell.recorder", { wave, hears: [listener] }),
      ];
      return findProblems({ modules, finishedWaves });
    };

    it.each([0, 1, 2])("accepts the wave of the first sender while %i waves are finished", (n) => {
      expect(findMarkProblems("note.changed from wave 3", { finishedWaves: n })).toEqual([]);
    });

    it("refuses the mark as soon as that wave is finished, and says what to write", () => {
      expect(findMarkProblems("note.changed from wave 3", { finishedWaves: 3 })).toEqual([
        'shell.recorder hears "note.changed from wave 3": write "note.changed" in its line. The module is of wave 1, ' +
          "note.changed is first sent in wave 3, and FINISHED_WAVES is 3.",
      ]);
      expect(findMarkProblems("note.changed", { finishedWaves: 3 })).toEqual([]);
    });

    it("refuses a mark on a module that is built no earlier than the sender", () => {
      expect(findMarkProblems("note.changed from wave 3", { wave: 3 })).toEqual([
        expect.stringContaining('write "note.changed" in its line. The module is of wave 3'),
      ]);
      expect(findMarkProblems("note.changed", { wave: 3 })).toEqual([]);
    });

    it.each([
      "note.changed",
      "note.changed from wave 2",
      "note.changed from wave 4",
      "note.changed from wave 5",
    ] as const)('refuses "%s" at once, because the first sender comes with wave 3', (listener) => {
      expect(findMarkProblems(listener)).toEqual([
        `shell.recorder hears "${listener}": write "note.changed from wave 3" in its line. The module is of wave 1, ` +
          "note.changed is first sent in wave 3, and FINISHED_WAVES is 0.",
      ]);
    });
  });
});
