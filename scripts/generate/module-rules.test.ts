import { EVENTS, type EventName } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import type { Layer } from "../structure/config.ts";
import type { ModuleRow } from "./module-row.ts";
import { findListProblems } from "./module-rules.ts";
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

const problemsWith = (...more: readonly ModuleRow[]): readonly string[] =>
  findListProblems([...GOOD, ...more], LAYERS);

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

    expect(findListProblems(quiet, LAYERS)).toEqual([
      expect.stringContaining("nobody sends pro.changed"),
      expect.stringContaining("nobody hears look.changed"),
    ]);
  });
});
