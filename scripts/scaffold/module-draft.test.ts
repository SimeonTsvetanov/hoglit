// What a draft takes from the module plan, and what it leaves to the author. That the files are right code is shown for
// every layer in commands.test.ts.
import { APP_LANGUAGES, type ModuleId } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { CONFIG_FILE } from "../structure/config.ts";
import type { Draft } from "./draft.ts";
import { draftModule } from "./module-draft.ts";
import type { PlannedModule } from "./module-plan.ts";
import { madeUpFiles } from "./test/made-up-files.ts";
import { plannedModule } from "./test/planned-module.ts";

const MODULE_LIST = "app/src/modules.ts";

interface MadeUp {
  readonly id: ModuleId;
  readonly plan?: Partial<PlannedModule>;
  readonly files?: Readonly<Record<string, string>>;
}

/** Drafts one planned module in a repository that has a list of modules and the manifests in `files`. */
function draft({ id, plan, files }: MadeUp): Draft {
  const texts = {
    [MODULE_LIST]: 'import type { AppModule } from "./x.ts";\nconst MODULES = [];',
    "packages/core/package.json": '{"exports":{}}',
    "packages/platform/package.json": '{"exports":{}}',
    "packages/engines/package.json": '{"exports":{}}',
    [CONFIG_FILE]: '{"entries":["a.ts"],"awaited":[]}',
    ...files,
  };
  return draftModule(id, [plannedModule(id, plan)], madeUpFiles(texts));
}

const manifestOf = ({ newFiles }: Draft): string =>
  Object.entries(newFiles).find(([path]) => path.endsWith("/module.ts"))?.[1] ?? "";

describe("the manifest of a draft", () => {
  it("has the wave and the sentence of the module plan", () => {
    const manifest = manifestOf(draft({ id: "feature.notes", plan: { wave: 3 } }));
    expect(manifest).toContain("wave: 3,");
    expect(manifest).toContain('what: "Does something",');
  });

  it("needs only what its code uses, also when more is built: a missing need stops the app", () => {
    const needs = ["core.contracts", "engine.marks", "platform.storage"];
    const files = {
      "packages/platform/src/storage/module.ts": "",
      [MODULE_LIST]: 'import { a } from "./a.ts";\nconst MODULES = [platformStorage];',
    };
    const manifest = manifestOf(draft({ id: "feature.notes", plan: { needs }, files }));
    expect(manifest).toContain('needs: ["core.contracts","shell.layers"],');
    expect(manifest).toContain(
      "// TODO(feature.notes): the module plan names engine.marks, platform.storage. Add each together with the code that",
    );
  });

  it("of a feature has the form that the shell can draw, and its words", () => {
    const { newFiles } = draft({ id: "feature.book-notes" });
    const manifest = newFiles["app/src/features/book-notes/module.ts"] ?? "";
    expect(manifest).toContain('import type { Feature } from "../../shell/layers/index.ts";');
    expect(manifest).toContain('import { bookNotesWords } from "./words.ts";');
    expect(manifest).toContain("words: bookNotesWords,");
    expect(manifest).toContain("} satisfies Feature);");
    const words = newFiles["app/src/features/book-notes/words.ts"];
    for (const language of APP_LANGUAGES) expect(words).toContain(`"./words/${language}.json"`);
  });

  it("of another layer has neither", () => {
    const manifest = manifestOf(draft({ id: "shell.toolbar" }));
    expect(manifest).not.toMatch(/words|satisfies/);
  });

  it("has no TODO for a need that it names already", () => {
    const manifest = manifestOf(draft({ id: "core.text", plan: { needs: ["core.contracts"] } }));
    expect(manifest).not.toContain("TODO");
  });

  it("promises no event, and says which ones the module plan names", () => {
    const plan = { emits: ["note.changed"], hears: ["book.added", "book.removed"] };
    const manifest = manifestOf(draft({ id: "feature.notes", plan }));
    expect(manifest).toContain("emits: [],");
    expect(manifest).toContain(
      "the module plan names note.changed. Add each together with the code",
    );
    expect(manifest).toContain("hears: {},");
    expect(manifest).toContain("the module plan names book.added, book.removed. Add each together");
  });

  it("says that a listener with a wave mark may wait, and says so of no other", () => {
    const readHears = (hears: readonly string[]): string =>
      manifestOf(draft({ id: "shell.notes", plan: { hears } })).replaceAll(/\s+\/\/ /g, " ");
    const names = "the module plan names book.added";

    expect(readHears(["book.added", "note.changed from wave 3"])).toContain(
      `${names}, note.changed from wave 3. Add each together with its listener; one "from wave N" may wait for that ` +
        'wave (docs/STACK.md, "The generator").',
    );
    expect(readHears(["book.added"])).toContain(`${names}. Add each together with its listener.`);
  });

  it("says how it is switched off exactly when the module plan does", () => {
    const off = 'No "notes"';
    expect(manifestOf(draft({ id: "feature.notes" }))).toContain('switchedOff: "never",');
    expect(manifestOf(draft({ id: "feature.notes", plan: { off } }))).toContain(
      'switchedOff: { by: ["release"], readerNotices: "No \\"notes\\"" },',
    );
    expect(manifestOf(draft({ id: "edge.relay", plan: { off } }))).toContain('by: ["build"]');
  });

  it("leaves the choice of the switch to the author", () => {
    const planned = draft({ id: "shell.notes", plan: { off: "No notes" } });
    expect(manifestOf(planned)).toContain("// TODO(shell.notes): the module plan names no switch.");
    expect(manifestOf(draft({ id: "shell.notes" }))).not.toContain("names no switch");
  });

  it.each([
    ["reader bar", "the module plan puts it here: reader bar. Name the slots,"],
    ["", "the module plan names no place. Name the slots,"],
  ])('says where the reader finds a feature with the place "%s"', (slot, sentence) => {
    const plan = { slot, tier: "free" };
    expect(manifestOf(draft({ id: "feature.notes", plan }))).toContain(sentence);
  });
});

describe("the other parts of a draft", () => {
  it("are a sentence in every language, marked as unfinished", () => {
    const { newFiles } = draft({ id: "feature.notes" });
    for (const language of APP_LANGUAGES) {
      const words = newFiles[`app/src/features/notes/words/${language}.json`] ?? "";
      expect(JSON.parse(words)).toEqual({ "public.sentence": "TODO: Does something" });
    }
  });

  it("are what the command cannot do for the layer", () => {
    expect(draft({ id: "platform.net" }).note).toContain("its port needs a body in AppBodies");
    expect(draft({ id: "engine.pages" }).note).toContain("BOOK_FORMATS");
    expect(draft({ id: "feature.notes" }).note).toBeUndefined();
  });
});

describe("the draft of a book format", () => {
  it("lies among the formats, and its door leads there", () => {
    const { newFiles, changedFiles } = draft({ id: "engine.fb2" });
    expect(Object.keys(newFiles)).toContain("packages/engines/src/formats/fb2/module.ts");
    expect(JSON.parse(changedFiles["packages/engines/package.json"] ?? "")).toEqual({
      exports: { "./fb2": "./src/formats/fb2/index.ts" },
    });
  });

  it("speaks to readers, and asks for its opener", () => {
    const planned = draft({ id: "engine.fb2" });
    expect(Object.keys(planned.newFiles)).toContain(
      "packages/engines/src/formats/fb2/words/bg.json",
    );
    expect(manifestOf(planned)).toContain('publicWords: { sentence: "public.sentence"');
    expect(manifestOf(planned)).toContain("load its opener");
    expect(planned.note).toContain("A book format");
  });
});

describe("the place of a draft in the list of modules", () => {
  const listWith = (modules: string, id: ModuleId = "engine.pages"): string => {
    const files = { [MODULE_LIST]: `import { a } from "./a.ts";\nconst MODULES = [${modules}];` };
    const { changedFiles } = draft({ id, files });
    const list = changedFiles[MODULE_LIST] ?? "";
    return list.slice(list.indexOf("[")).replace(/\s+/g, " ");
  };

  it.each([
    [
      "between the layers",
      "platformStorage, shellEvents",
      "[platformStorage, enginePages, shellEvents];",
    ],
    [
      "in its layer by the alphabet",
      "engineEpub, enginePlayer",
      "[engineEpub, enginePages, enginePlayer];",
    ],
    ["first", "shellEvents", "[ enginePages,shellEvents];"],
    [
      "where it can, in a list nobody sorted",
      "shellEvents, engineEpub",
      "[shellEvents, engineEpub, enginePages];",
    ],
    [
      "not decided by what is no manifest",
      "shellEvents, ...more",
      "[ enginePages,shellEvents, ...more];",
    ],
  ])("is %s", (_place, before, after) => {
    expect(listWith(before)).toBe(after);
  });

  it("is after every other layer for a feature", () => {
    expect(listWith("platformStorage, shellEvents", "feature.notes")).toBe(
      "[platformStorage, shellEvents, featureNotes];",
    );
  });
});

describe("the door of a server module, which no route imports yet", () => {
  const RULE = "dead files";

  it("is written down as awaited, beside what already waits", () => {
    const other = { rule: RULE, file: "edge/src/other/index.ts", task: "edge.other" };
    const files = { [CONFIG_FILE]: JSON.stringify({ entries: ["a.ts"], awaited: [other] }) };
    const { changedFiles } = draft({ id: "edge.relay", files });
    expect(JSON.parse(changedFiles[CONFIG_FILE] ?? "")).toEqual({
      entries: ["a.ts"],
      awaited: [other, { rule: RULE, file: "edge/src/relay/index.ts", task: "edge.relay" }],
    });
  });

  it("is no concern of the other layers: the app or a package opens their doors", () => {
    expect(draft({ id: "feature.notes" }).changedFiles).not.toHaveProperty([CONFIG_FILE]);
    expect(draft({ id: "core.text" }).changedFiles).not.toHaveProperty([CONFIG_FILE]);
  });

  it("is not guessed at when the settings are damaged", () => {
    const files = { [CONFIG_FILE]: '{"awaited":{}}' };
    expect(() => draft({ id: "edge.relay", files })).toThrow('has no list "awaited"');
  });
});

describe("a module that cannot be drafted", () => {
  it("is one the module plan does not name: the message holds the line to fill in", () => {
    const plan = [plannedModule("feature.notes"), plannedModule("edge.relay")];
    const refuse = (): unknown => draftModule("feature.nots", plan, madeUpFiles({}));
    expect(refuse).toThrow("feature.nots is not in docs/architecture/modules.mjs");
    expect(refuse).toThrow("The layer has feature.notes.");
    expect(refuse).toThrow(
      "m('feature.nots', 'What it does', ['core.contracts'], { wave: 1, tier: 'none', off: '—', " +
        "emits: [], hears: [], slot: 'where the reader finds it' }),",
    );
    expect(refuse).toThrow("explain its name in docs/GLOSSARY.md");
  });

  it("gets a line with no more fields than its layer has", () => {
    expect(() => draftModule("edge.nots", [], madeUpFiles({}))).toThrow(
      "m('edge.nots', 'What it does', ['core.contracts'], { wave: 1, tier: 'none', off: '—' }),",
    );
  });

  it("is one whose folder is there, whatever is in it", () => {
    const files = { "app/src/features/notes/state.ts": "" };
    expect(() => draft({ id: "feature.notes", files })).toThrow(
      "feature.notes has its folder already, app/src/features/notes: go on there. Nothing was written.",
    );
  });
});
