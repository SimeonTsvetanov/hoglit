// Which sections Settings lists. How one is drawn, and what stands in the place of one that fails, needs a browser:
// tests/e2e/pages/prepared-app/settings.spec.ts.
import type { FeatureManifest, ModuleId } from "@app/core/contracts";
import { describe, expect, it, vi } from "vitest";
import { startRegistry } from "../../shell/registry/index.ts";
import { shellWords } from "../../shell/words/index.ts";
import { listSections } from "./list-sections.ts";
import { featureSettings } from "./module.ts";

/** A made-up feature that the reader can turn off: this module under another name. */
const featureOf = (
  id: ModuleId<"feature">,
  own: Pick<FeatureManifest, "settings"> = {},
): FeatureManifest => ({
  ...featureSettings,
  needs: [],
  switchedOff: { by: ["personal"], readerNotices: "Nothing" },
  ...own,
  id,
});

const HELP = featureOf("feature.help", { settings: () => Promise.resolve() });
const NOTES = featureOf("feature.notes");
const STATS = featureOf("feature.stats", { settings: () => Promise.resolve() });

const idsOf = (sections: ReturnType<typeof listSections>) => sections.map(({ of }) => of.id);

describe("listSections", () => {
  it("keeps the order of the module list", () => {
    expect(idsOf(listSections([HELP, STATS]))).toEqual(["feature.help", "feature.stats"]);
    expect(idsOf(listSections([STATS, HELP]))).toEqual(["feature.stats", "feature.help"]);
  });

  it("gives each section with its own module, so that it gets the right context and words", () => {
    expect(listSections([STATS])).toEqual([{ of: STATS, load: STATS.settings }]);
  });

  it("leaves out a module without a section, also one of another layer", () => {
    expect(idsOf(listSections([shellWords, NOTES, STATS]))).toEqual(["feature.stats"]);
    expect(listSections([shellWords, NOTES])).toEqual([]);
  });

  it("loads nothing: a section is loaded only when it is drawn", () => {
    const load = vi.fn(() => Promise.resolve());
    expect(listSections([featureOf("feature.help", { settings: load })])).toHaveLength(1);
    expect(load).not.toHaveBeenCalled();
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
    expect(idsOf(listSections(registry.running()))).toEqual(["feature.help", "feature.stats"]);
  });
});
