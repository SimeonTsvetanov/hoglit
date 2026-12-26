// Every fault that stops the start, with its whole message: whoever meets one has nothing else to go by.
import { definePort } from "@app/core/contracts";
import { describe, expect, it, vi } from "vitest";
import {
  engineModule,
  featureModule,
  platformModule,
  shellModule,
  startWith,
} from "./test/example-modules.ts";

vi.mock("@app/core/entitlements", () => import("./test/made-up-tiers.ts"));

const storage = platformModule("platform.storage");
const storageBody = definePort("platform.storage").bind({});

describe("startRegistry throws for", () => {
  it("a module that is in the list twice", () => {
    const modules = [shellModule("shell.look"), storage, shellModule("shell.look")];
    expect(() => startWith({ modules })).toThrow(
      "shell.look is in the module list twice. Remove one of its two lines in MODULES.",
    );
  });

  it.each(["platform.storage", "engine.jobs", "shell.import"] as const)(
    "a needed module that is not in the list: %s",
    (need) => {
      // The missing one stands last, behind a core rule: every need is looked at, not only the first.
      const modules = [featureModule("feature.library", { needs: ["core.library", need] })];
      expect(() => startWith({ modules, bodies: [storageBody] })).toThrow(
        `feature.library needs ${need}, which is not in the module list. ` +
          `Add the manifest of ${need} to MODULES, or remove it from the "needs" of feature.library.`,
      );
    },
  );

  it.each([
    shellModule("shell.words", { needs: ["platform.storage"] }),
    featureModule("feature.library", { needs: ["platform.storage"] }),
  ])("a port without a body, needed by $id", (module) => {
    // The faulty module does not stand first: the needs of every module are looked at.
    expect(() => startWith({ modules: [storage, module] })).toThrow(
      `${module.id} needs platform.storage, whose port has no body. ` +
        'Hand a body to startRegistry, made with the "bind" of that port.',
    );
  });

  it.each([
    featureModule("feature.reader", { needs: ["shell.registry", "engine.epub"] }),
    engineModule("engine.comic", { needs: ["engine.epub"] }),
  ])("a book format that $id needs by name", (module) => {
    const opens = {
      knows: () => Promise.resolve(() => false),
      opener: () => Promise.reject(new Error("not loaded")),
    };
    const epub = engineModule("engine.epub", { opens });
    expect(() => startWith({ modules: [epub, shellModule("shell.registry"), module] })).toThrow(
      `${module.id} needs engine.epub, which opens a book format, and nobody may rely on one format. ` +
        `Remove it from the "needs" of ${module.id}, and find the engine by the content of the file: ` +
        '"openerOf" of the context.',
    );
  });

  it.each([
    ["never", featureModule("feature.library")],
    [
      "only by the reader",
      featureModule("feature.library", {
        switchedOff: { by: ["personal"], readerNotices: "No shelf" },
      }),
    ],
  ])("a dormant module that is switched off %s", (_, library) => {
    const dormant = new Set([library.id]);
    expect(() => startWith({ modules: [library], dormant })).toThrow(
      "feature.library is in DORMANT, but its manifest does not name the release switch. " +
        'Add "release" to its "switchedOff.by", or remove it from DORMANT.',
    );
  });

  it("a Pro module that is never switched off, wherever it stands in the list", () => {
    const modules = [shellModule("shell.look"), featureModule("feature.sync")];
    expect(() => startWith({ modules })).toThrow(
      "feature.sync is Pro in core.entitlements, but its manifest says that it is never switched off. " +
        'Say in "switchedOff" what the reader notices without it, or change its row in core.entitlements.',
    );
  });
});

describe("startRegistry accepts", () => {
  it("a full list in any order; a needed core rule is not looked for in it", () => {
    const modules = [
      featureModule("feature.library", { needs: ["core.library", "shell.import"] }),
      shellModule("shell.import", { needs: ["platform.storage"] }),
      storage,
    ];
    expect(startWith({ modules, bodies: [storageBody] }).running()).toEqual(modules);
  });

  it("a module that needs an engine which opens no book format", () => {
    const pages = engineModule("engine.pages");
    const modules = [pages, featureModule("feature.reader", { needs: ["engine.pages"] })];
    expect(startWith({ modules }).running()).toEqual(modules);
  });

  it("a platform module without a body, as long as no module needs it", () => {
    expect(startWith({ modules: [storage] }).running()).toEqual([storage]);
  });

  it("dormant and saved ids that are not in this build", () => {
    const states = { dormant: new Set(["feature.gone"] as const), personalOff: new Set(["old"]) };
    expect(startWith({ modules: [storage], ...states }).running()).toEqual([storage]);
  });

  it("a Pro module that can be switched off", () => {
    const switchedOff = { by: ["release"], readerNotices: "Places stay on each device" } as const;
    const modules = [featureModule("feature.sync", { switchedOff })];
    expect(startWith({ modules }).modules).toEqual(modules);
  });

  it("a module with a Pro part inside that is never switched off: it runs for everyone", () => {
    const modules = [featureModule("feature.reader")];
    expect(startWith({ modules }).running()).toEqual(modules);
  });
});
