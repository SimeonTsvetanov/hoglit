import { defineModule } from "@app/core/contracts";
import { describe, expect, it, vi } from "vitest";
import { findUnknownTiers, joinLists, type ListSources, type ModuleList } from "./module-list.ts";
import { rowOf } from "./manifest-row.ts";
import type { ModuleRow } from "./module-row.ts";
import type { PlannedListener } from "./planned-listener.ts";
import { buildLending, lending, planLending, planModule } from "./test/made-up-modules.ts";

const MODULE_PLAN = "docs/architecture/modules.mjs";

// The rows of the real table may change at any time.
vi.mock(import("@app/core/entitlements"), () => ({
  tierOf: (id) => (id === "feature.notes" ? "pro" : "free"),
}));

/** Joins the lists; without other news no wave is finished. */
const join = (sources: Partial<ListSources>): ModuleList =>
  joinLists({ plan: [], built: [], finishedWaves: 0, ...sources });

describe("findUnknownTiers", () => {
  it("reports a row for a module that nobody planned, and no other", () => {
    expect(findUnknownTiers([planLending()], ["feature.lending", "feature.lendnig"])).toEqual([
      `core.entitlements has a row for feature.lendnig, which is not in ${MODULE_PLAN}: correct its name or remove it.`,
    ]);
  });
});

describe("joinLists", () => {
  it("keeps the order of the plan and takes a built module from its manifest", () => {
    const first = planModule("core.text");
    const last = planModule("core.sync");
    const { modules, problems } = join({
      plan: [first, planLending({ slot: "the menu of a book" }), last],
      built: [buildLending()],
    });

    expect(problems).toEqual([]);
    expect(modules).toEqual([
      first,
      { ...rowOf(lending), folder: "app/src/features/lending", toCome: [] },
      last,
    ]);
  });

  it.each<{ changes: Partial<ModuleRow>; problem: string }>([
    {
      changes: { what: "Lends" },
      problem: 'what is "Lends a book to a friend" in the code and "Lends"',
    },
    { changes: { wave: 4 }, problem: "wave is 3 in the code and 4" },
    {
      changes: { needs: ["core.library"] },
      problem: "needs has platform.storage in the code, but not",
    },
    { changes: { emits: [] }, problem: "emits has book.removed in the code, but not" },
    {
      changes: { hears: ["book.added"] },
      problem: "hears has book.finished in the code, but not",
    },
    { changes: { off: "—" }, problem: 'switchedOff is "No Lend button" in the code and "never"' },
    {
      changes: { tier: "pro" },
      problem: "the tier in core.entitlements is free in the code and pro",
    },
  ])("reports the field that differs: $problem", ({ changes, problem }) => {
    const { problems } = join({ plan: [planLending(changes)], built: [buildLending()] });

    expect(problems).toEqual([
      expect.stringContaining(`feature.lending: ${problem} in ${MODULE_PLAN}. Correct the one`),
    ]);
  });

  it("finds no difference in the order of a list, nor between no tier and free", () => {
    const line = planLending({ needs: ["core.library", "platform.storage"], tier: "none" });

    expect(join({ plan: [line], built: [buildLending()], finishedWaves: 7 }).problems).toEqual([]);
  });

  describe("with a module of which only a slice is built", () => {
    const plan = [
      planLending({
        needs: ["core.library", "platform.storage", "shell.import"],
        emits: ["book.removed", "note.changed"],
        hears: ["pro.changed", "book.added", "book.finished"],
      }),
    ];
    const built = [buildLending()];

    it("shows the finished module and names what is still to come", () => {
      const { modules, problems } = join({ plan, built, finishedWaves: 2 });

      expect(problems).toEqual([]);
      expect(modules).toMatchObject([
        {
          needs: ["core.library", "platform.storage", "shell.import"],
          emits: ["book.removed", "note.changed"],
          hears: ["pro.changed", "book.added", "book.finished"],
          toCome: ["shell.import", "note.changed", "pro.changed"],
        },
      ]);
    });

    it("names an event once that it will both send and hear", () => {
      const both = [planLending({ emits: ["note.changed"], hears: ["note.changed"] })];

      expect(join({ plan: both, built }).modules).toMatchObject([{ toCome: ["note.changed"] }]);
    });

    it("reports everything that is still missing once its wave is finished", () => {
      const lacks = (what: string): unknown =>
        expect.stringContaining(
          `feature.lending: ${what} in the code, although wave 3 is finished and it stands in ${MODULE_PLAN}`,
        );

      expect(join({ plan, built, finishedWaves: 3 }).problems).toEqual([
        lacks("needs lacks shell.import"),
        lacks("emits lacks note.changed"),
        lacks("hears lacks pro.changed"),
      ]);
    });
  });

  describe("with a listener whose sender comes in a later wave", () => {
    const ownWave = lending.wave;
    const missing = "hears lacks note.changed in the code, although wave 3 is finished";
    const problemsOf = (listener: PlannedListener, finishedWaves: number): readonly string[] =>
      join({
        plan: [planLending({ hears: ["book.finished", "book.added", listener] })],
        built: [buildLending()],
        finishedWaves,
      }).problems;

    it("does not miss it in a finished wave when it is marked", () => {
      expect(problemsOf("note.changed from wave 5", ownWave)).toEqual([]);
      expect(problemsOf("note.changed from wave 5", 4)).toEqual([]);
    });

    it("misses it when it is not marked, or when the wave of the mark is finished too", () => {
      expect(problemsOf("note.changed", ownWave)).toEqual([expect.stringContaining(missing)]);
      expect(problemsOf("note.changed from wave 5", 5)).toEqual([expect.stringContaining(missing)]);
    });

    it("accepts a listener that is written early, and shows until then that it is still to come", () => {
      const hears = [
        "book.finished",
        "book.added from wave 5",
        "note.changed from wave 5",
      ] as const;
      const { modules, problems } = join({
        plan: [planLending({ hears })],
        built: [buildLending()],
      });

      expect(problems).toEqual([]);
      expect(modules).toMatchObject([{ hears, toCome: ["note.changed"] }]);
    });
  });

  describe("with core.contracts, which every module uses for its manifest", () => {
    const { needs } = lending;
    const withContracts = [...needs, "core.contracts"] as const;

    it("does not miss it in a manifest that leaves it out, not even in a finished wave", () => {
      const plan = [planLending({ needs: withContracts })];
      const { modules, problems } = join({ plan, built: [buildLending()], finishedWaves: 3 });

      expect(problems).toEqual([]);
      expect(modules).toMatchObject([{ toCome: [] }]);
    });

    it("accepts it in a manifest whose line in the plan leaves it out", () => {
      const built = [{ ...buildLending(), manifest: { ...lending, needs: withContracts } }];

      expect(join({ plan: [planLending()], built }).problems).toEqual([]);
    });

    it("treats shell.layers alike in a feature, and only there: every feature needs it for its form", () => {
      const needsLayers = [...needs, "shell.layers"] as const;
      const feature = { ...buildLending(), manifest: { ...lending, needs: needsLayers } };
      expect(join({ plan: [planLending()], built: [feature] }).problems).toEqual([]);

      const { wave, what, switchedOff, emits, hears } = lending;
      const shared = { wave, what, needs: needsLayers, switchedOff, emits, hears };
      const toolbar = defineModule({ ...shared, id: "shell.toolbar" });
      const { problems } = join({
        plan: [planLending({ id: "shell.toolbar", layer: "shell", name: "toolbar" })],
        built: [{ ...buildLending(), manifest: toolbar }],
      });
      expect(problems.join()).toContain("needs has shell.layers in the code, but not");
    });
  });

  it("reports every module of a finished wave that is not built", () => {
    const plan = [
      planModule("core.text", { wave: 1 }),
      planLending({ wave: 3 }),
      planModule("core.sync", { wave: 2 }),
      planModule("core.convert", { wave: 4 }),
    ];
    const { problems } = join({ plan, built: [buildLending()], finishedWaves: 3 });

    expect(problems).toEqual([
      "core.text is not built, although wave 1 is finished: build it, or correct its wave or FINISHED_WAVES in " +
        `${MODULE_PLAN}.`,
      expect.stringContaining("core.sync is not built, although wave 2 is finished"),
    ]);
  });

  it.each([
    { tier: "pro", problems: [] },
    {
      tier: "free",
      problems: [
        expect.stringContaining(
          "feature.notes: the tier in core.entitlements is pro in the code and free",
        ) as unknown,
      ],
    },
  ] as const)(
    "compares the tier of a module before it is built: $tier in the plan",
    ({ tier, problems }) => {
      expect(join({ plan: [planModule("feature.notes", { tier })] }).problems).toEqual(problems);
    },
  );

  it("reports a tier that does not exist: the compiler looks at the plan only after this command", () => {
    const tier = "Mixed" as ModuleRow["tier"]; // because a misspelt word is what is tested

    expect(join({ plan: [planLending({ tier })] }).problems).toEqual([
      `feature.lending: ${MODULE_PLAN} has no tier called "Mixed": write one of none, free, pro, mixed.`,
    ]);
  });

  it("reports a built module that nobody planned, and its folder", () => {
    expect(join({ built: [buildLending()] }).problems).toEqual([
      expect.stringContaining(
        `feature.lending (app/src/features/lending) is not in ${MODULE_PLAN}`,
      ),
    ]);
  });

  it("reports a module that stands or is built twice", () => {
    const { problems } = join({
      plan: [planLending(), planLending()],
      built: [buildLending(), buildLending()],
    });

    expect(problems).toEqual([
      `feature.lending stands twice in ${MODULE_PLAN}: remove one line.`,
      expect.stringContaining("feature.lending is built in two folders"),
    ]);
  });
});
