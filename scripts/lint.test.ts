// The rules of eslint.config.js that keep a promise of docs/PLAN.md and that a small change could switch off without
// a sound. Each text is linted as if it were the named file, which has to exist: typed lint asks its project.
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import { getFileInfo } from "prettier";
import { describe, expect, it, vi } from "vitest";

// The first text waits until TypeScript has read the projects, which can take seconds on a busy computer.
vi.setConfig({ testTimeout: 30_000 });

const RULES_UNDER_TEST: ReadonlySet<string> = new Set([
  "no-restricted-globals",
  "no-restricted-imports",
  "no-restricted-properties",
  "no-restricted-syntax",
  "@typescript-eslint/no-restricted-types",
  "@typescript-eslint/triple-slash-reference",
  "react-x/exhaustive-deps",
  "react-x/rules-of-hooks",
]);
const CORE = "packages/core/src/contracts/result.ts";
const PLATFORM = "packages/platform/src/storage/index.ts";
const TOOL_CONFIG = "vitest.config.ts";
const FEATURE_MANIFEST = "app/src/features/library/module.ts";
const FEATURE_PART = "app/src/features/library/ui/shelf-screen.tsx";
const LAYERS_PART = "app/src/shell/layers/ui/layers.tsx";
const LAYERS_KIT = "app/src/shell/layers/test/made-up-features.tsx";
const FRAME_LOOP = "app/src/shell/motion/movement.ts";
const DELETION = "app/src/shell/recorder/delete-history.ts";
const DELETION_CALLER = "app/src/features/help/deletion.ts";
const RECORDER_PART = "app/src/shell/recorder/open-book.ts";
const ENGINE = "packages/engines/src/pages/index.ts";
const BROWSER_TEST = "tests/e2e/shipped/offline.spec.ts";

const eslint = new ESLint({
  cwd: fileURLToPath(new URL("..", import.meta.url)),
  ruleFilter: ({ ruleId }) => RULES_UNDER_TEST.has(ruleId),
});

/** Returns the line and the rule of each finding, like `1 no-restricted-syntax`. */
async function lint(text: string, filePath: string): Promise<readonly string[]> {
  const results = await eslint.lintText(text, { filePath });
  return results.flatMap(({ messages }) =>
    messages.map(({ line, ruleId, message }) => `${String(line)} ${ruleId ?? message}`),
  );
}

describe("core only calculates", () => {
  it.each([
    "document.title;",
    'await fetch("a");',
    "globalThis.localStorage;",
    "const { fetch } = globalThis;",
    "const given = { fetch };",
    "new Image();",
    'new BroadcastChannel("a");',
    "process.env;",
    "const a = (location) => location; a(location);",
  ])("refuses %s", async (text) => {
    expect(await lint(text, CORE)).toEqual(["1 no-restricted-globals"]);
  });

  it.each(['import "node:fs";', 'import "node:test";', 'import "http";'])(
    "refuses %s",
    async (text) => {
      expect(await lint(text, CORE)).toEqual(["1 no-restricted-imports"]);
    },
  );

  it.each([
    "declare const fetch: (address: string) => Promise<unknown>;",
    "declare function fetch(address: string): Promise<unknown>;",
    "export declare let document: { title: string };",
    'void import("node:fs");',
    'void import("fs");',
  ])("refuses the way around it: %s", async (text) => {
    expect(await lint(text, CORE)).toEqual(["1 no-restricted-syntax"]);
  });

  it.each([
    "place.location;",
    "const row = { history: 3 };",
    "function open(document) { return document.title; }",
    'import { limit } from "./url.ts";',
    "Math.max(1, 2);",
    'new Intl.Segmenter("bg");',
  ])("leaves %s alone", async (text) => {
    expect(await lint(text, CORE)).toEqual([]);
  });

  it.each(["new Date();", "Date.now();", "const clock = Date;", "new Date(0).getDay();"])(
    "refuses the clock and the time zone: %s",
    async (text) => {
      expect(await lint(text, CORE)).toEqual(["1 no-restricted-globals"]);
    },
  );

  it("refuses a date that arrives as an argument, which has the same time zone", async () => {
    expect(await lint("interface Given { at: Date }", CORE)).toEqual([
      "1 @typescript-eslint/no-restricted-types",
    ]);
  });

  it.each([
    "Math.random();",
    "const { random } = Math;",
    "new Intl.DateTimeFormat().format();",
    'document["innerHTML"] = "a";',
  ])("refuses the property in %s", async (text) => {
    expect(await lint(text, CORE)).toContain("1 no-restricted-properties");
  });

  it("keeps its whole list in test code too", async () => {
    // Compares the settings and lints no text: core has no kit yet, and typed lint reads only a file that exists.
    const listOf = async (path: string): Promise<unknown> => {
      const settings = await eslint.calculateConfigForFile(path);
      return settings?.rules?.["no-restricted-syntax"];
    };
    expect(await listOf("packages/core/src/metrics/test/kit.ts")).toEqual(await listOf(CORE));
  });

  it("leaves the browser, Node, the clock and chance to the other layers", async () => {
    const text =
      'import "node:fs"; void import("node:fs"); declare const a: string; document.title;' +
      "Date.now(); type Moment = Date; Math.random(); new Intl.DateTimeFormat();";

    expect(await lint(text, PLATFORM)).toEqual([]);
  });
});

describe("a later import in core", () => {
  it("may load a word file of its own module, and nothing else", async () => {
    expect(await lint('void import("./words/en.json");', CORE)).toEqual([]);
    expect(await lint('void import("./words/../secret.json");', CORE)).toEqual([
      "1 no-restricted-syntax",
    ]);
  });
});

describe("a component", () => {
  it.each([
    "<p>Shelf</p>",
    "<p>Рафт</p>",
    '<p>{"Shelf"}</p>',
    "<p>{`Shelf ${count}`}</p>",
    '<p>{isOpen ? "Open" : null}</p>',
    '<p>{isOpen && "Open"}</p>',
    '<img alt="A shelf" />',
    '<button aria-label={"Close"} />',
    '<button title={isOpen ? "Close" : undefined} />',
    '<p>{isKnown && (isOpen ? null : "Closed")}</p>',
    '<p>{isKnown && (isOpen ? count && "Open" : null)}</p>',
    '<p aria-roledescription="shelf" />',
    '<p aria-valuetext="Half read" />',
    '<p aria-placeholder="Title" />',
    '<p aria-braillelabel="shf" />',
    '<option label="Shelf" />',
  ])("has no text of its own: %s", async (jsx) => {
    expect(await lint(`const part = ${jsx};`, FEATURE_PART)).toEqual(["1 no-restricted-syntax"]);
  });

  it.each([
    '<p>{say("shelf.empty")}</p>',
    '<p className="library-empty">1 / 2</p>',
    '<img alt="" />',
    '<button aria-label={say("close")} lang="bg" />',
    '<p>{isOpen === "yes" && <b className="library-empty" />}</p>',
  ])("may show the text of a key: %s", async (jsx) => {
    expect(await lint(`const part = ${jsx};`, FEATURE_PART)).toEqual([]);
  });

  it.each([
    '<path fill="#fff" />',
    '<path stroke="white" />',
    '<path stop-color="red" />',
    '<path fill={"#fff"} />',
    '<path fill={isOpen ? "#fff" : "none"} />',
    '<path fill={isKnown && (isOpen ? "none" : "#fff")} />',
    "<path fill={`#${code}`} />",
    "<p style={{ margin: 0 }} />",
  ])("has no colour and no style of its own: %s", async (jsx) => {
    expect(await lint(`const part = ${jsx};`, FEATURE_PART)).toEqual(["1 no-restricted-syntax"]);
  });

  it.each([
    '<path fill="none" stroke="currentColor" />',
    '<path fill={kind === "main" ? "none" : null} />',
  ])("may draw without a colour, or in that of its text: %s", async (jsx) => {
    expect(await lint(`const part = ${jsx};`, FEATURE_PART)).toEqual([]);
  });

  it("may say where it stands when it belongs to the layers, but not in which colour", async () => {
    const styles = ["insetInlineStart: 0", 'color: "#fff"', 'boxShadow: "0 0 4px black"'];
    const text = styles.map((style) => `void (<p style={{ ${style} }} />);`).join("\n");
    expect(await lint(text, LAYERS_PART)).toEqual([
      "2 no-restricted-syntax",
      "3 no-restricted-syntax",
    ]);
  });

  it.each([FEATURE_PART, LAYERS_KIT])("turns no text into HTML in %s", async (path) => {
    const lines = [
      "void (<p dangerouslySetInnerHTML={{ __html: text }} />);",
      'createElement("p", { dangerouslySetInnerHTML: { __html: text } });',
      'void (<p {...{ "dangerouslySetInnerHTML": { __html: text } }} />);',
    ];
    expect(await lint(lines.join("\n"), path)).toEqual([
      "1 no-restricted-syntax",
      "2 no-restricted-syntax",
      "3 no-restricted-syntax",
    ]);
  });

  it("obeys the rules of React's hooks", async () => {
    const text = `import { useEffect, useState } from "react";
export function Part({ name }: { readonly name: string }): string {
  if (name === "") useState(1);
  useEffect(() => { console.warn(name); }, []);
  return name;
}`;
    expect(await lint(text, FEATURE_PART)).toEqual([
      "3 react-x/rules-of-hooks",
      "4 react-x/exhaustive-deps",
    ]);
  });
});

describe("the frame loop", () => {
  const text = "requestAnimationFrame(draw);\nwindow.requestAnimationFrame(draw);";

  it("is the only place that asks for a frame", async () => {
    expect(await lint(text, FEATURE_PART)).toEqual([
      "1 no-restricted-globals",
      "2 no-restricted-properties",
    ]);
    expect(await lint(text, FRAME_LOOP)).toEqual([]);
  });
});

describe("a part that is fetched later", () => {
  it("is asked for so that a missing style is heard too", async () => {
    const file = '"../shelf-store.ts"';
    const text = `void import(${file}).then(use, forget);\nvoid import(${file}).then(use);\nvoid load().then(use, forget);`;
    expect(await lint(text, FEATURE_PART)).toEqual(["1 no-restricted-syntax"]);
  });
});

describe("the deletion of facts", () => {
  const RULE = "1 no-restricted-imports";
  const LATER = "1 no-restricted-syntax";

  it.each([
    'import { eraserPort } from "@app/platform/storage"; eraserPort;',
    'import * as storage from "@app/platform/storage"; storage;',
    'export { eraserPort } from "@app/platform/storage";',
  ])("is refused to the rest of the app: %s", async (text) => {
    for (const path of [FEATURE_PART, LAYERS_PART, RECORDER_PART, ENGINE]) {
      expect(await lint(text, path), path).toEqual([RULE]);
    }
    expect(await lint(text, DELETION)).toEqual([]);
  });

  it.each([
    ["packages/platform/src/files/web.ts", "../storage/index.ts"],
    ["packages/platform/src/storage/save-choice.ts", "./index.ts"],
    ["packages/platform/src/storage/save-choice.ts", "./eraser-port.ts"],
  ])("is refused to the other services of the device: %s from %s", async (path, door) => {
    expect(await lint(`import { eraserPort } from "${door}"; eraserPort;`, path)).toEqual([RULE]);
  });

  it.each([
    [FEATURE_MANIFEST, "../../shell/recorder/index.ts"],
    ["app/src/start-app.ts", "./shell/recorder/index.ts"],
    [LAYERS_PART, "../../recorder/index.ts"],
    [RECORDER_PART, "./index.ts"],
    [RECORDER_PART, "./delete-history.ts"],
  ])("is started by nobody else, whatever the path: %s from %s", async (path, door) => {
    const text = `import { deleteHistory } from "${door}"; deleteHistory;`;
    expect(await lint(text, path)).toEqual([RULE]);
  });

  it.each([
    [FEATURE_MANIFEST, "@app/platform/storage"],
    [FEATURE_MANIFEST, "../../shell/recorder/index.ts"],
    [LAYERS_PART, "../../recorder/index.ts"],
    [RECORDER_PART, "./delete-history.ts"],
    [RECORDER_PART, "./index.ts"],
    [ENGINE, "@app/platform/storage"],
    [PLATFORM, "./eraser-port.ts"],
  ])("cannot be reached by a later import: %s from %s", async (path, door) => {
    expect(await lint(`void import("${door}");`, path)).toEqual([LATER]);
  });

  it("is started by the feature that asks first, which makes no deletion of its own", async () => {
    const start = 'import { deleteHistory } from "../../shell/recorder/index.ts"; deleteHistory;';
    expect(await lint(start, DELETION_CALLER)).toEqual([]);
    const own = 'import { eraserPort } from "@app/platform/storage"; eraserPort;';
    expect(await lint(own, DELETION_CALLER)).toEqual([RULE]);
  });

  it("leaves the rest of both doors open", async () => {
    const text =
      'import { storagePort } from "@app/platform/storage"; storagePort;' +
      'import { openBook } from "../../shell/recorder/index.ts"; openBook;';
    expect(await lint(text, FEATURE_MANIFEST)).toEqual([]);
  });
});

describe("the manifest of a feature", () => {
  it("says that it is one, so that the compiler checks its screens", async () => {
    expect(await lint("defineModule({ slots: {} });", FEATURE_MANIFEST)).toEqual([
      "1 no-restricted-syntax",
    ]);
    expect(await lint("defineModule({ slots: {} } satisfies Feature);", FEATURE_MANIFEST)).toEqual(
      [],
    );
  });
});

describe("a browser test", () => {
  it("takes its pictures without giving the page another window", async () => {
    expect(await lint("await page.screenshot();", BROWSER_TEST)).toEqual([
      "1 no-restricted-properties",
    ]);
  });
});

describe("a browser test that cannot pass", () => {
  it.each([
    'test.skip(({ browserName }) => browserName !== "chromium", "quiet");',
    'test.fixme("a test", () => {});',
    'test.describe.skip("a group", () => {});',
    "testInfo.skip();",
    "const { skip } = testInfo;",
  ])("is an exception with a reason, and never skipped: %s", async (text) => {
    expect(await lint(text, BROWSER_TEST)).toEqual(["1 no-restricted-properties"]);
  });

  it("may be told to fail, as the exceptions do", async () => {
    expect(await lint("testInfo.fail(true, reason);", BROWSER_TEST)).toEqual([]);
  });
});

describe("comments that add types", () => {
  it.each([
    '/// <reference lib="dom" />',
    '/// <reference types="node" />',
    '/// <reference path="../a.d.ts" />',
  ])("are refused: %s", async (text) => {
    expect(await lint(text, PLATFORM)).toEqual(["1 @typescript-eslint/triple-slash-reference"]);
  });
});

describe("default exports", () => {
  it.each([CORE, PLATFORM])("are refused in %s", async (path) => {
    expect(await lint("export default 1;", path)).toEqual(["1 no-restricted-syntax"]);
  });

  it("are left to the settings of a tool, which requires one", async () => {
    expect(await lint("export default 1;", TOOL_CONFIG)).toEqual([]);
  });
});

describe("star exports", () => {
  it.each([CORE, PLATFORM, TOOL_CONFIG])("are refused in %s", async (path) => {
    const text = 'export * from "./a.ts";\nexport * as all from "./a.ts";';

    expect(await lint(text, path)).toEqual(["1 no-restricted-syntax", "2 no-restricted-syntax"]);
  });

  it("are not confused with a door that names what it gives away (PLAN §11, point 2)", async () => {
    expect(await lint('export { a } from "./a.ts";', PLATFORM)).toEqual([]);
  });
});

describe("code of others, copied as it is", () => {
  const COPY = "packages/engines/src/vendor/foliate-js";
  /** What we wrote beside it, and what only looks like it. */
  const OURS = [
    `${COPY}/paginator.d.ts`,
    `${COPY}/declared-names.test.ts`,
    `${COPY}/door.ts`,
    "packages/engines/src/vendor/a.js",
    "packages/engines/src/paginator.js",
    "packages/engines/src/vendor-extra/a.js",
    "app/src/vendor/a.js",
  ];

  it.each([`${COPY}/paginator.js`, `${COPY}/original/paginator.js`])(
    "is left alone by lint and by Prettier: %s",
    async (path) => {
      expect(await eslint.isPathIgnored(path)).toBe(true);
      expect(await getFileInfo(path, { ignorePath: ".prettierignore" })).toMatchObject({
        ignored: true,
      });
    },
  );

  it.each(OURS)("does not free our own code: %s", async (path) => {
    expect(await eslint.isPathIgnored(path)).toBe(false);
    expect(await getFileInfo(path, { ignorePath: ".prettierignore" })).toMatchObject({
      ignored: false,
    });
  });

  it("does not free our own code from the limits of size", async () => {
    const settings = await eslint.calculateConfigForFile(`${COPY}/door.ts`);

    expect(settings?.rules).toMatchObject({
      "max-lines": [2, { max: 300 }],
      "max-lines-per-function": [2, { max: 60 }],
    });
  });
});
