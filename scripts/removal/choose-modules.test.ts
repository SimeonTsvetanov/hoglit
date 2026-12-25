import { describe, expect, it } from "vitest";
import { MODULES as APP_MODULES } from "../../app/src/modules.ts";
import { chooseModules, chooseTonight, findNeededBy, type ListedModule } from "./choose-modules.ts";
import { loadModuleList } from "./load-module-list.ts";

// Each kind of switch once, and the need that counts stands behind another one.
const SPEECH: ListedModule = {
  id: "engine.speech",
  needs: ["core.contracts"],
  switchedOff: { by: ["build"], readerNotices: "Nothing" },
};
const ALOUD: ListedModule = {
  id: "feature.readaloud",
  needs: ["core.contracts", "engine.speech"],
  switchedOff: { by: ["personal"], readerNotices: "Nothing" },
};
const STATS: ListedModule = {
  id: "feature.stats",
  needs: [],
  switchedOff: { by: ["release"], readerNotices: "Nothing" },
};
const READER: ListedModule = { id: "feature.reader", needs: [], switchedOff: "never" };
const MODULES = [SPEECH, ALOUD, STATS, READER];

describe("chooseModules", () => {
  it("takes every module that has a switch, whichever it is, so a new one joins by itself", () => {
    expect(chooseModules([], MODULES)).toEqual([SPEECH, ALOUD, STATS]);
  });

  it("takes only the ones asked for", () => {
    expect(chooseModules(["feature.readaloud"], MODULES)).toEqual([ALOUD]);
  });

  it.each(["feature.reader", "feature.nots", "--all"])("refuses %s and names the others", (id) => {
    expect(() => chooseModules([id, "engine.speech"], MODULES)).toThrow(
      `${id}: no module of MODULES that can be switched off. Choose from: engine.speech, feature.readaloud, feature.stats.`,
    );
  });
});

it("takes every module out once in a few nights, three in each", () => {
  const eight = Array.from({ length: 8 }, (): ListedModule => ({ ...STATS }));
  const nights = [1, 2, 3].map((day) => chooseTonight(eight, new Date(Date.UTC(2026, 11, day))));
  expect(nights.map((some) => some.length).toSorted()).toEqual([2, 3, 3]);
  expect(new Set(nights.flat())).toEqual(new Set(eight));
  expect(chooseTonight([], new Date())).toEqual([]);
});

describe("findNeededBy", () => {
  it("finds nobody", () => {
    expect(findNeededBy(ALOUD.id, MODULES)).toBeUndefined();
  });

  it("tells who can be switched off from who is always there", () => {
    const reader: ListedModule = { ...READER, needs: ["core.contracts", "engine.speech"] };
    expect(findNeededBy(SPEECH.id, [SPEECH, ALOUD, STATS, reader])).toEqual({
      switchable: ["feature.readaloud"],
      neverOff: ["feature.reader"],
    });
  });
});

it("loads the modules of the app, as the app itself lists them", async () => {
  expect(await loadModuleList()).toEqual(APP_MODULES);
});
