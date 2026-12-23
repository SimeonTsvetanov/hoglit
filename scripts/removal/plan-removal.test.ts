// What goes with a module, shown on made-up files. The last test asks it for the modules of this repository, so that a
// list written in another way is noticed at every push and not in the night after.
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { MODULES } from "../../app/src/modules.ts";
import { readTexts } from "../structure/files-on-disk.ts";
import { chooseModules } from "./choose-modules.ts";
import { planRemoval } from "./plan-removal.ts";

const LIST = "app/src/modules.ts";
const ERRORS = "packages/core/src/contracts/errors.ts";

/** A repository with `feature.notes`, `engine.speech` and a failure of each. */
const TEXTS: Readonly<Record<string, string>> = {
  [LIST]:
    'import { engineSpeech } from "@app/engines/speech";\n' +
    'import { featureNotes } from "./features/notes/index.ts";\n' +
    "export const MODULES = [engineSpeech, featureNotes];",
  [ERRORS]:
    'export const ERROR_CODES = { NOTE_LOST: "feature.notes", VOICE_LOST: "engine.speech" } as const;',
  "packages/engines/package.json": '{"exports":{"./speech":"a","./speech/kit":"b","./pages":"c"}}',
  "packages/engines/src/speech/module.ts": "",
  "app/src/features/notes/module.ts": "",
};

const plan = (id: "feature.notes" | "engine.speech", texts = TEXTS) =>
  planRemoval(id, new Map(Object.entries(texts)));

describe("planRemoval", () => {
  it("deletes the folder, and takes the module out of the module list and the list of failures", () => {
    const { deleted, changed } = plan("feature.notes");
    expect(deleted).toEqual(["app/src/features/notes"]);
    expect(changed).toEqual([
      {
        path: LIST,
        text:
          'import { engineSpeech } from "@app/engines/speech";\n' +
          "export const MODULES = [engineSpeech,];",
        loses: "its import and its line in MODULES",
      },
      {
        path: ERRORS,
        text: 'export const ERROR_CODES = { VOICE_LOST: "engine.speech" } as const;',
        loses: "its failure codes",
      },
    ]);
  });

  it("closes the doors of a module that its package offers", () => {
    expect(plan("engine.speech").changed).toContainEqual({
      path: "packages/engines/package.json",
      text: '{"exports":{"./pages":"c"}}',
      loses: "its doors",
    });
  });

  it("does not touch the list of failures when the module has none", () => {
    const { changed } = plan("feature.notes", { ...TEXTS, [ERRORS]: "const ERROR_CODES = {};" });
    expect(changed.map(({ path }) => path)).toEqual([LIST]);
  });

  it("deletes the browser tests that have the name or the whole id of the module, and no other", () => {
    const tests = {
      "tests/e2e/pages/notes/page.ts": "",
      "tests/e2e/pages/notes/kit.spec.ts": "",
      "tests/e2e/pages/notes-list/page.ts": "",
      "tests/e2e/shipped/notes.spec.ts": "",
      "tests/e2e/shipped/feature.notes.spec.ts": "",
      "tests/e2e/shipped/shipped.spec.ts": "",
      "tests/structure/notes.fixture.ts": "",
    };
    expect(plan("feature.notes", { ...TEXTS, ...tests }).deleted).toEqual([
      "app/src/features/notes",
      "tests/e2e/pages/notes",
      "tests/e2e/shipped/notes.spec.ts",
      "tests/e2e/shipped/feature.notes.spec.ts",
    ]);
  });

  it("leaves the browser tests of a shared name to the other module, and takes those with the whole id", () => {
    const tests = {
      "app/src/features/speech/module.ts": "",
      "tests/e2e/pages/speech/kit.spec.ts": "",
      "tests/e2e/pages/engine.speech/page.ts": "",
      "tests/e2e/shipped/feature.speech.spec.ts": "",
      "tests/e2e/shipped/engine.speech.spec.ts": "",
    };
    expect(plan("engine.speech", { ...TEXTS, ...tests }).deleted).toEqual([
      "packages/engines/src/speech",
      "tests/e2e/pages/engine.speech",
      "tests/e2e/shipped/engine.speech.spec.ts",
    ]);
  });

  it.each([
    [
      "the folder is elsewhere",
      { "app/src/features/notes/module.ts": undefined },
      "feature.notes is not in app/src/features/notes: move it there, or teach moduleFolder",
    ],
    [
      "the module list has no line for it",
      { [LIST]: 'import { featureNotes } from "a";\nconst MODULES = [...FEATURES];' },
      "app/src/modules.ts has no line featureNotes in MODULES: write the list out",
    ],
    [
      "a list has moved",
      { [ERRORS]: undefined },
      `There is no ${ERRORS}, which names the modules: correct its path`,
    ],
  ])("refuses when %s", (_reason, change, message) => {
    const texts = Object.entries({ ...TEXTS, ...change }).flatMap(([path, text]) =>
      text === undefined ? [] : [[path, text] as const],
    );
    expect(() => planRemoval("feature.notes", new Map(texts))).toThrow(message);
  });

  it("finds everything it looks for in this repository", () => {
    const texts = readTexts(fileURLToPath(new URL("../../", import.meta.url)));
    for (const { id } of chooseModules([], MODULES)) {
      expect(planRemoval(id, texts).changed.map(({ path }) => path)).toContain(LIST);
    }
  });
});
