import { describe, expect, it } from "vitest";
import {
  findBrokenRules,
  findFailuresExceptDeadFiles,
  makeModule,
} from "./test/made-up-repository.ts";

const NOTES = "app/src/features/notes";
const LOOK = "app/src/shell/look";
const STORAGE = "packages/platform/src/storage";

/** Four modules in three packages. `feature.notes` names what it uses, without `core.contracts`. */
const MODULES = {
  ...makeModule("packages/core/src/contracts", "core.contracts"),
  ...makeModule(STORAGE, "platform.storage", ["core.contracts"]),
  ...makeModule("packages/platform/src/net", "platform.net", ["core.contracts"]),
  ...makeModule(LOOK, "shell.look", ["platform.storage"]),
  ...makeModule("app/src/features/stats", "feature.stats", ["shell.look"]),
  ...makeModule(NOTES, "feature.notes", ["shell.look", "platform.storage"]),
};

/** Returns the names of the rules that one more file breaks. */
function rulesBrokenBy(path: string, code: string): readonly string[] {
  return findBrokenRules({ ...MODULES, [path]: code });
}

it("nothing objects to the modules themselves", () => {
  expect(findFailuresExceptDeadFiles(MODULES)).toEqual([]);
});

describe("module doors", () => {
  it.each([
    { name: "a file", code: 'import "../../shell/look/tokens.ts";' },
    { name: "a type", code: 'import type { A } from "../../shell/look/tokens.ts";' },
    { name: "the manifest", code: 'import "../../shell/look/module.ts";' },
    { name: "the words", code: 'import "../../shell/look/words/en.json";' },
    { name: "a worker", code: 'new URL("../../shell/look/worker.ts", import.meta.url);' },
    { name: "a pattern in the module", code: 'import.meta.glob("../../shell/look/*.ts");' },
    { name: "a pattern over modules", code: 'import.meta.glob("../../shell/*/index.ts");' },
    { name: "a pattern with a choice", code: 'import.meta.glob("../../shell/{look,words}/a.ts");' },
    { name: "a choice in brackets", code: 'import.meta.glob("../../shell/@(look|words)/a.ts");' },
    { name: "a pattern with an open letter", code: 'import.meta.glob("../../shell/loo?/a.ts");' },
    { name: "an index.ts further in", code: 'import "../../shell/look/parts/index.ts";' },
  ])("are the only way in, not $name", ({ code }) => {
    expect(rulesBrokenBy(`${NOTES}/a.ts`, code)).toEqual(["module doors"]);
  });

  it.each([`${NOTES}/a.test.ts`, "app/src/start-app.ts", "app/src/main.web.ts"])(
    "hold for %s too",
    (path) => {
      const address = path.startsWith(NOTES)
        ? "../../shell/look/tokens.ts"
        : "./shell/look/tokens.ts";

      expect(rulesBrokenBy(path, `import "${address}";`)).toEqual(["module doors"]);
    },
  );

  it("hold between two modules of one package", () => {
    expect(rulesBrokenBy("packages/platform/src/net/a.ts", 'import "../storage/port.ts";')).toEqual(
      ["module doors", "needs"],
    );
  });

  it.each(["../../shell/look/index.ts", "../../shell/look/", "../../shell/look", "./b.ts"])(
    "are open: %s",
    (address) => {
      expect(rulesBrokenBy(`${NOTES}/a.ts`, `import "${address}";`)).toEqual([]);
    },
  );

  it("are what a test is sent to when it wants code that ships", () => {
    const files = { ...MODULES, [`${NOTES}/a.test.ts`]: 'import "../../shell/look/tokens.ts";' };

    expect(findFailuresExceptDeadFiles(files)).toEqual([
      expect.stringContaining("Import its door, app/src/shell/look/index.ts"),
    ]);
  });

  describe("on the way to a kit", () => {
    const kit = { [`${LOOK}/test/kit.ts`]: "" };

    it("send a test to a door that does not ship", () => {
      const files = {
        ...MODULES,
        ...kit,
        [`${NOTES}/a.test.ts`]: 'import "../../shell/look/test/kit.ts";',
      };

      expect(findFailuresExceptDeadFiles(files)).toEqual([
        expect.stringContaining(
          'Give a kit a door of its own, named "kit", under "exports" in app/package.json, and import it by that name.',
        ),
      ]);
    });

    it("are not in the way of that door", () => {
      const files = {
        ...MODULES,
        ...kit,
        "app/package.json":
          '{ "name": "@app/app", "exports": { "./shell/look/kit": "./src/shell/look/test/kit.ts" } }',
        [`${NOTES}/a.test.ts`]: 'import "@app/app/shell/look/kit";',
      };

      expect(findBrokenRules(files)).toEqual([]);
    });
  });

  it("do not concern a module that lists its own files", () => {
    expect(rulesBrokenBy(`${STORAGE}/a.ts`, 'import.meta.glob("./steps/*.ts");')).toEqual([]);
  });

  it("leave the way from one package into another to the doors of packages", () => {
    const code = 'import "../../platform/src/storage/port.ts";';

    expect(rulesBrokenBy("packages/engines/src/a.ts", code)).toEqual(["package doors"]);
  });

  it("include every door in exports, when it is used by its name", () => {
    const code = 'import "@app/platform/storage/memory";';

    expect(rulesBrokenBy("packages/platform/src/net/a.test.ts", code)).toEqual([]);
  });

  it("do not concern a test outside the layers", () => {
    expect(rulesBrokenBy("tests/e2e/a.spec.ts", 'import "../../app/src/shell/look/a.ts";')).toEqual(
      [],
    );
  });
});

describe("separate features", () => {
  it.each([
    { name: "the door", code: 'import "../stats/index.ts";' },
    { name: "a type", code: 'import type { A } from "../stats/index.ts";' },
    { name: "a later load", code: 'void import("../stats/index.ts");' },
    { name: "a style file", code: 'import "../stats/a.css";' },
    { name: "a pattern", code: 'import.meta.glob("../*/index.ts");' },
    { name: "a feature that is not there", code: 'import "../lookup/index.ts";' },
  ])("do not import one another: $name", ({ code }) => {
    expect(rulesBrokenBy(`${NOTES}/a.ts`, code)).toEqual(["separate features"]);
  });

  it("do not even in a test, which would break when the other one is deleted", () => {
    expect(rulesBrokenBy(`${NOTES}/a.test.ts`, 'import "../stats/index.ts";')).toEqual([
      "separate features",
    ]);
  });
});

describe("needs", () => {
  it("name every module that is used, by a type too", () => {
    const code = 'import type { A } from "@app/platform/storage";';

    expect(rulesBrokenBy("app/src/features/stats/a.ts", code)).toEqual(["needs"]);
    expect(rulesBrokenBy(`${NOTES}/a.ts`, code)).toEqual([]);
  });

  it("may leave out core.contracts when they name another module", () => {
    expect(rulesBrokenBy(`${NOTES}/a.ts`, 'import "@app/core/contracts";')).toEqual([]);
  });

  it("may not leave it out when they name nothing", () => {
    const files = {
      ...MODULES,
      ...makeModule(LOOK, "shell.look"),
      [`${LOOK}/a.ts`]: 'import "@app/core/contracts";',
    };

    expect(findFailuresExceptDeadFiles(files)).toEqual([
      expect.stringContaining("shell.look does not name core.contracts as a need"),
    ]);
  });

  it("do not limit a test, nor a file that several modules share", () => {
    const code = 'import "@app/platform/storage";';

    expect(rulesBrokenBy("app/src/features/stats/a.test.ts", code)).toEqual([]);
    expect(rulesBrokenBy("packages/engines/src/vendor/a.ts", code)).toEqual([]);
  });
});

describe("bodies", () => {
  const BY_NAME = 'import "@app/platform/storage/memory";';
  const BY_TYPE = 'import type { A } from "@app/platform/storage/memory";';

  it.each([
    { name: "a feature", path: `${NOTES}/a.ts`, code: BY_NAME },
    {
      name: "the shell",
      path: `${LOOK}/a.ts`,
      code: BY_TYPE,
    },
    { name: "the start of the app", path: "app/src/start-app.ts", code: BY_NAME },
    { name: "a script", path: "scripts/a.ts", code: BY_NAME },
    {
      name: "its own module",
      path: `${STORAGE}/index.ts`,
      code: 'export { a } from "./memory.ts";',
    },
    {
      name: "a path without its ending",
      path: `${STORAGE}/index.ts`,
      code: 'export { a } from "./memory";',
    },
  ])("are not chosen by $name", ({ path, code }) => {
    const memory = { [`${STORAGE}/memory.ts`]: "" };

    expect(findBrokenRules({ ...MODULES, ...memory, [path]: code })).toEqual(["bodies"]);
  });

  it("are not given away by the door of their own module, which is told to stop", () => {
    const files = { ...MODULES, [`${STORAGE}/index.ts`]: 'export { a } from "./memory.ts";' };

    expect(findFailuresExceptDeadFiles(files)).toEqual([
      expect.stringContaining("Remove this import: the body has a door of its own"),
    ]);
  });

  it("are left to the layers where platform may not be imported at all", () => {
    const files = {
      ...MODULES,
      [`${STORAGE}/memory.ts`]: "",
      "packages/core/src/contracts/a.ts": BY_NAME,
    };

    expect(findBrokenRules(files)).toEqual(["layer boundaries"]);
  });

  it("are known behind a longer name too", () => {
    const files = {
      ...MODULES,
      "packages/platform/package.json":
        '{ "name": "@app/platform", "exports": { "./storage/web/dexie": "./src/storage/web/dexie.ts" } }',
      "app/src/start-app.ts": 'import "@app/platform/storage/web/dexie";',
    };

    expect(findBrokenRules(files)).toEqual(["bodies"]);
  });

  it.each(["app/src/main.web.ts", "app/src/main.android.ts", `${NOTES}/a.test.ts`])(
    "are open to %s",
    (path) => {
      expect(rulesBrokenBy(path, BY_NAME)).toEqual([]);
    },
  );

  it("are found in platform only: another package may have such a door", () => {
    const files = {
      ...MODULES,
      ...makeModule("packages/engines/src/speech", "engine.speech"),
      "packages/engines/package.json":
        '{ "name": "@app/engines", "exports": { "./speech/cloud": "./src/speech/cloud.ts" } }',
      "app/src/start-app.ts": 'import "@app/engines/speech/cloud";',
    };

    expect(findFailuresExceptDeadFiles(files)).toEqual([]);
  });
});
