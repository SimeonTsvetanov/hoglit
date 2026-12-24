// The four switches together, seen from outside: every position of all four for one module that has them all, and what
// is left of that module in the app.
import type { SwitchName } from "@app/core/contracts";
import { describe, expect, it, vi } from "vitest";
import { featureModule, shellModule, startWith } from "./test/example-modules.ts";
import type { Registry } from "./index.ts";

vi.mock("@app/core/entitlements", () => import("./test/made-up-tiers.ts"));

const [on, off] = ["on", "off"] as const;
type Position = typeof on | typeof off;
/** Where the four switches stand. */
type Positions = readonly [build: Position, release: Position, pro: Position, personal: Position];
/** One row: the positions, and which of the switches is the reason when the module is off. */
type Combination = readonly [...positions: Positions, offBy: SwitchName | undefined];

// The columns are what makes this a table, so the formatter keeps out.
// prettier-ignore
const COMBINATIONS: readonly Combination[] = [
  // build release Pro  personal  the switch that keeps the module off
  [  on,   on,     on,  on,       undefined  ],
  [  on,   on,     on,  off,      "personal" ],
  [  on,   on,     off, on,       "pro"      ],
  [  on,   on,     off, off,      "pro"      ],
  [  on,   off,    on,  on,       "release"  ],
  [  on,   off,    on,  off,      "release"  ],
  [  on,   off,    off, on,       "release"  ],
  [  on,   off,    off, off,      "release"  ],
  [  off,  on,     on,  on,       "build"    ],
  [  off,  on,     on,  off,      "build"    ],
  [  off,  on,     off, on,       "build"    ],
  [  off,  on,     off, off,      "build"    ],
  [  off,  off,    on,  on,       "build"    ],
  [  off,  off,    on,  off,      "build"    ],
  [  off,  off,    off, on,       "build"    ],
  [  off,  off,    off, off,      "build"    ],
];

/** Pro in the made-up table, so the module under test has all four switches. */
const TESTED = "feature.sync";
/**
 * Free and never switched off. Its listener loads exactly like the one of the module under test and stands after it in
 * the list, so once it has heard an event, the other would have heard it too.
 */
const ALWAYS_ON = "feature.library";

/** Starts a registry with the module under test at the given positions. `heard` fills with the ids of who hears. */
function startAt([build, release, pro, personal]: Positions): {
  readonly registry: Registry;
  readonly heard: readonly string[];
} {
  const heard: string[] = [];
  const part = () => Promise.resolve("part");
  const everything = (id: string) => ({
    hears: { "book.added": () => Promise.resolve(() => void heard.push(id)) },
    slots: { "home.top": part },
    settings: { place: "numbers", load: part } as const,
  });
  const tested = featureModule(TESTED, {
    ...everything(TESTED),
    switchedOff: { by: ["build", "release", "personal"], readerNotices: "Each device for itself" },
  });
  const registry = startWith({
    modules: [
      shellModule("shell.import", { emits: ["book.added"] }),
      ...(build === "on" ? [tested] : []),
      featureModule(ALWAYS_ON, everything(ALWAYS_ON)),
    ],
    dormant: new Set(release === "on" ? [] : [tested.id]),
    hasPro: pro === "on",
    personalOff: new Set(personal === "on" ? [] : [tested.id]),
  });
  return { registry, heard };
}

/** Finds who fills the slot and who has a settings section, in the way a screen does: only from `running()`. */
function findShown(registry: Registry): Readonly<Record<"slots" | "settings", readonly string[]>> {
  const features = registry.running().filter((module) => "slots" in module);
  return {
    slots: features.filter(({ slots }) => "home.top" in slots).map(({ id }) => id),
    settings: features.filter(({ settings }) => settings !== undefined).map(({ id }) => id),
  };
}

describe("the four switches", () => {
  it("are all here, in each of the 16 combinations", () => {
    expect(new Set(COMBINATIONS.map((row) => row.slice(0, 4).join())).size).toBe(16);
  });

  it.each(COMBINATIONS)(
    "build %s, release %s, Pro %s, personal %s → offBy: %s",
    async (build, release, pro, personal, offBy) => {
      const { registry, heard } = startAt([build, release, pro, personal]);
      registry.contextOf("shell.import").send("book.added", { bookId: "b1" });
      await vi.waitFor(() => {
        expect(heard).toContain(ALWAYS_ON);
      });

      // Off is absent everywhere, on is present everywhere: there is no module that shows but does not hear.
      const present = offBy === undefined ? [TESTED, ALWAYS_ON] : [ALWAYS_ON];
      expect(registry.offBy(TESTED)).toBe(offBy);
      expect(findShown(registry)).toEqual({ slots: present, settings: present });
      expect(heard).toEqual(present);
    },
  );
});
