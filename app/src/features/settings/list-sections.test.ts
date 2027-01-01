// Which sections Settings lists. How one is drawn, and what stands in the place of one that fails, needs a browser:
// tests/e2e/pages/prepared-app/settings.spec.ts.
import { type FeatureManifest, type ModuleId, SETTINGS_PLACES } from "@app/core/contracts";
import { describe, expect, it, vi } from "vitest";
import { startRegistry } from "../../shell/registry/index.ts";
import { shellWords } from "../../shell/words/index.ts";
import { listSections } from "./list-sections.ts";
import { settingsWords } from "./words.ts";

/** A made-up feature that the reader can turn off. */
const featureOf = (
  id: ModuleId<"feature">,
  own: Pick<FeatureManifest, "settings"> = {},
): FeatureManifest => ({
  id,
  wave: 1,
  what: "Made up for a test",
  needs: [],
  switchedOff: { by: ["personal"], readerNotices: "Nothing" },
  emits: [],
  hears: {},
  slots: {},
  words: settingsWords,
  publicWords: { sentence: "public.sentence", questions: [] },
  ...own,
});

const load = () => Promise.resolve();
const HELP = featureOf("feature.help", { settings: { place: "privacy", load } });
const NOTES = featureOf("feature.notes");
const STATS = featureOf("feature.stats", { settings: { place: "numbers", load } });

const idsOf = (sections: ReturnType<typeof listSections>) => sections.map(({ of }) => of.id);

describe("listSections", () => {
  it("puts each section where its manifest says, in whatever order the modules come", () => {
    const lent = featureOf("feature.lending", { settings: { place: "reading", load } });
    const inOrder = ["feature.stats", "feature.lending", "feature.help"];
    expect(idsOf(listSections([HELP, lent, STATS]))).toEqual(inOrder);
    expect(idsOf(listSections([STATS, HELP, lent]))).toEqual(inOrder);
  });

  it("has the order that was decided: W5, then installing, the backup, the space and the privacy", () => {
    const daily = [
      "look",
      "goal",
      "reminder",
      "numbers",
      "reading",
      "dictionaries",
      "e-ink",
      "language",
    ];
    expect(SETTINGS_PLACES).toEqual([...daily, "install", "profile", "backup", "space", "privacy"]);
  });

  it("gives each section with its own module, so that it gets the right context and words", () => {
    expect(listSections([STATS])).toEqual([{ of: STATS, load }]);
  });

  it("leaves out a module without a section, also one of another layer", () => {
    expect(idsOf(listSections([shellWords, NOTES, STATS]))).toEqual(["feature.stats"]);
    expect(listSections([shellWords, NOTES])).toEqual([]);
  });

  it("loads nothing: a section is loaded only when it is drawn", () => {
    const loadLate = vi.fn(() => Promise.resolve());
    const settings = { place: "look", load: loadLate } as const;
    expect(listSections([featureOf("feature.help", { settings })])).toHaveLength(1);
    expect(loadLate).not.toHaveBeenCalled();
  });

  it("follows the switches: the section of a module that goes off is gone, and comes back with it", async () => {
    const registry = startRegistry({
      modules: [HELP, STATS],
      bodies: [],
      dormant: new Set(),
      hasPro: false,
      personalOff: new Set(),
      savePersonal: () => Promise.resolve({ ok: true, value: undefined }),
    });
    await registry.setPersonal("feature.help", false);
    expect(idsOf(listSections(registry.running()))).toEqual(["feature.stats"]);
    await registry.setPersonal("feature.help", true);
    expect(idsOf(listSections(registry.running()))).toEqual(["feature.stats", "feature.help"]);
  });
});
