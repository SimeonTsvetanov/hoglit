// The licence texts that go with the app: on the real app, and on made-up ones with packages of every kind.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { build } from "vite";
import { describe, expect, it, vi } from "vitest";
import { COPIED_LIBRARIES, parseCopiedLibrary } from "../../scripts/shared/copied-library.ts";
import { addLicenceTexts } from "../build/licence-texts.ts";
import { buildMadeUpApp } from "./build-app.ts";

const FILE = "third-party-licenses.txt";

/** Returns the titles of the blocks: "react 19.3.1: MIT". */
const titlesIn = (text: string): readonly string[] =>
  [...text.matchAll(/^={72}\n(.+)\n={72}$/gm)].map(([, title = ""]) => title);

describe("the licence texts of the app", () => {
  it("name React and the font with their full texts, no build tool, and are kept for use without a connection", async () => {
    vi.stubEnv("NODE_ENV", "production"); // because Vitest sets "test", and React has other files for that
    const root = join(import.meta.dirname, ".."); // the folder app/
    const built = await build({ root, logLevel: "silent", build: { write: false } });
    const files = "output" in built ? built.output : [];
    const textOf = (name: string): string => {
      const file = files.find(({ fileName }) => fileName === name);
      return file?.type === "asset" ? file.source.toString() : "";
    };
    const text = textOf(FILE);

    expect(text).toMatch(/^react \d\S+: MIT\n=+\n\nMIT License\n\nCopyright \(c\) Meta Platforms/m);
    expect(text).toMatch(
      /^@fontsource-variable\/sofia-sans \d\S+: OFL-1\.1\n=+\n\nCopyright 2019/m,
    );
    expect(text).toContain("SIL OPEN FONT LICENSE Version 1.1");
    expect(text).toContain("THE FONT SOFTWARE IS PROVIDED");
    // The build itself works with these. They are installed beside React.
    expect(titlesIn(text).join("\n")).not.toMatch(/^(?:vite|rolldown|typescript|lightningcss) /m);
    expect(textOf("service-worker.js")).toContain(`"/${FILE}"`);
  });
});

/** What a made-up package has instead of an MIT licence and its text. */
interface MadeUpPackage {
  readonly facts?: Readonly<Record<string, unknown>>;
  readonly files?: Readonly<Record<string, string>>;
  /** The folder it is installed in, when that is not `node_modules/<name>`. */
  readonly folder?: string;
}

/** Returns the files of a made-up package. It exports a function: of a constant the build would take over the value alone. */
function writePackage(
  name: string,
  {
    facts = { license: "MIT" },
    files = { LICENSE: `The licence of ${name}\n` },
    folder = `node_modules/${name}`,
  }: MadeUpPackage = {},
): Readonly<Record<string, string>> {
  const all = {
    "package.json": JSON.stringify({ name, version: "1.2.3", main: "index.js", ...facts }),
    "index.js": `export function write() { document.title += "${name}"; }`,
    ...files,
  };
  return Object.fromEntries(Object.entries(all).map(([path, text]) => [`${folder}/${path}`, text]));
}

/** Builds the smallest app with these files and returns its licence texts. */
async function writeTexts(files: Readonly<Record<string, string>>): Promise<string> {
  return (await buildMadeUpApp({ plugins: [addLicenceTexts()], files })).get(FILE) ?? "";
}

/** The code of an app that uses the package `pen`. */
const USES_PEN = 'import { write } from "pen"; write();';

describe("the licence texts of what opens a book", () => {
  it("are those of foliate-js, which is copied, and of the zip reader", async () => {
    // The real files in a made-up app: the real one has none of them before engine.epub is in it.
    const engines = join(import.meta.dirname, "../../packages/engines");
    const paths = [
      "src/vendor/foliate-js/paginator.js",
      "src/vendor/foliate-js/epub.js",
      "node_modules/@zip.js/zip.js/lib/zip-core-native.js",
    ].map((path) => JSON.stringify(join(engines, path)));
    const source = join(engines, "src/vendor/foliate-js/source.json");
    const { version } = parseCopiedLibrary(readFileSync(source, "utf8"), source);
    const text = await writeTexts({
      "main.ts": paths.map((path) => `void import(${path}).then(alert);`).join("\n"),
    });

    expect(titlesIn(text)).toEqual([
      "@zip.js/zip.js 2.28.0: BSD-3-Clause",
      `foliate-js ${version}: MIT`,
    ]);
    expect(text).toContain("Copyright (c) 2022 John Factotum\n\nPermission is hereby granted");
    expect(text).toContain("Copyright (c) 2023, Gildas Lormeau\n\nRedistribution and use");
  });

  it("fail the build when nobody wrote down where a copied library comes from, and say what to write", async () => {
    const files = {
      [`${COPIED_LIBRARIES}/pen/pen.js`]: 'export function write() { document.title += "pen"; }',
      "main.ts": `import { write } from "./${COPIED_LIBRARIES}/pen/pen.js"; write();`,
    };

    await expect(writeTexts(files)).rejects.toThrow(
      /vendor\/pen is in the built app, but this copied library has no source\.json .* Write one like that of foliate-js\./,
    );
  });
});

describe("addLicenceTexts", () => {
  it("lists in alphabetical order what is in the built files, and not what is only installed or not used", async () => {
    const text = await writeTexts({
      ...writePackage("pen"),
      ...writePackage("@tools/ink"),
      ...writePackage("installed"),
      ...writePackage("dropped"),
      "main.ts":
        'import { write } from "pen"; import { write as ink } from "@tools/ink"; import "./own.ts";' +
        'import { write as dropped } from "dropped"; if (import.meta.env.DEV) dropped(); write(); ink();',
      "own.ts": "alert(1);",
    });
    expect(titlesIn(text)).toEqual(["@tools/ink 1.2.3: MIT", "pen 1.2.3: MIT"]);
    expect(text).toContain("\n\nThe licence of pen\n");
  });

  it.each([
    ["a file that a style file asks for", 'import "./own.css";'],
    ["a style file", 'import "pen/pen.css";'],
    ["a style file that one of ours takes in", 'import "./takes-in.css";'],
    ["a later import", 'void import("pen").then(alert);'],
    ["a worker", 'new Worker(new URL("./own-worker.ts", import.meta.url), { type: "module" });'],
    [
      "a file that a worker asks for",
      'new Worker(new URL("./picture-worker.ts", import.meta.url), { type: "module" });',
    ],
    [
      "a style file in a worker",
      'new Worker(new URL("./style-worker.ts", import.meta.url), { type: "module" });',
    ],
  ])("finds a package that comes in through %s", async (_, code) => {
    const text = await writeTexts({
      ...writePackage("pen", {
        files: { LICENSE: "The licence of pen", "pen.svg": "<svg/>", "pen.css": "p { order: 1 }" },
      }),
      "own.css": "p { background: url(pen/pen.svg) }",
      "takes-in.css": '@import "./look.css";',
      "look.css": '@import "pen/pen.css";',
      "own-worker.ts": USES_PEN,
      "picture-worker.ts": 'import address from "pen/pen.svg?url"; postMessage(address);',
      "style-worker.ts": 'import look from "./look.css?inline"; postMessage(look);',
      "main.ts": code,
    });
    expect(titlesIn(text)).toEqual(["pen 1.2.3: MIT"]);
  });

  it("lists both packages when they bring the same picture, which the build writes only once", async () => {
    const files = { LICENSE: "A text", "a.svg": "<svg/>" };
    const text = await writeTexts({
      ...writePackage("pen", { files }),
      ...writePackage("ink", { files }),
      "own.css": "p { background: url(pen/a.svg), url(ink/a.svg) }",
      "main.ts": 'import "./own.css";',
    });
    expect(titlesIn(text)).toEqual(["ink 1.2.3: MIT", "pen 1.2.3: MIT"]);
  });

  it("lists a package once when the same version is installed in two folders", async () => {
    const text = await writeTexts({
      ...writePackage("pen"),
      ...writePackage("pen", { folder: "node_modules/ink/node_modules/pen" }),
      ...writePackage("ink", {
        files: { LICENSE: "The licence of ink", "index.js": 'export { write } from "pen";' },
      }),
      "main.ts": `${USES_PEN} import { write as ink } from "ink"; ink();`,
    });
    expect(titlesIn(text)).toEqual(["pen 1.2.3: MIT"]);
  });

  it("joins every licence file and the notice that Apache-2.0 asks for, and nothing else", async () => {
    const files = {
      "Notice.md": "Made by A\n",
      UNLICENSE: "Text 5",
      "MIT-LICENSE.txt": "Text 4",
      "licence_apache.md": "Text 6",
      "LICENSE.BSD": "Text 3",
      "LICENSE-MIT": "Text 2",
      COPYING: "Text 1",
      "licenses.md": "Text 7",
      // Names that only look alike.
      "LICENSES/one.txt": "in a folder",
      "licensee.txt": "a person",
      "no-license.txt": "a test file",
      "noticed.txt": "a story",
    };
    const text = await writeTexts({
      ...writePackage("pen", { files, facts: { license: "(MIT OR Apache-2.0)" } }),
      "main.ts": USES_PEN,
    });
    const line = "=".repeat(72);
    expect(text).toBe(
      "This app contains the packages below. Each keeps its own licence, and its full text follows.\n\n" +
        `${line}\npen 1.2.3: (MIT OR Apache-2.0)\n${line}\n\n` +
        "Text 1\n\nText 2\n\nText 3\n\nText 4\n\nText 5\n\nText 6\n\nText 7\n\nMade by A\n",
    );
  });

  const NO_TEXT = "has no licence text in a file named like LICENSE or COPYING";
  const NO_NAME = "does not name its licence as a text under `license` in its package.json";
  it.each<[string, MadeUpPackage]>([
    [NO_TEXT, { files: { "README.md": "MIT" } }],
    [NO_TEXT, { files: { LICENSE: " \n", NOTICE: "Made by A" } }],
    [NO_TEXT, { files: { "licenses.json": "{}", "license.js": "code();", "license.d.ts": "" } }],
    [NO_NAME, { facts: {} }],
    [NO_NAME, { facts: { license: " " } }],
    [NO_NAME, { facts: { license: { type: "MIT" } } }],
  ])("fails the build when a package in it %s, and says what to do: %j", async (lack, pen) => {
    await expect(writeTexts({ ...writePackage("pen", pen), "main.ts": USES_PEN })).rejects.toThrow(
      `pen 1.2.3 is in the built app, but it ${lack}, so the app may not be given to readers. Take a version`,
    );
  });

  it.each<[string, Readonly<Record<string, string>>]>([
    ["no package.json", {}],
    ["one without a name", { "package.json": '{"type":"module","license":"MIT"}', LICENSE: "Ink" }],
  ])(
    "fails the build when a package brings a copy of another one with %s, and says where it is",
    async (_, copy) => {
      const files = {
        ...writePackage("pen", {
          files: {
            LICENSE: "The licence of pen",
            "index.js": 'export { write } from "./dist/node_modules/ink/ink.js";',
            "dist/node_modules/ink/ink.js": 'export function write() { document.title += "ink"; }',
            ...Object.fromEntries(
              Object.entries(copy).map(([name, text]) => [`dist/node_modules/ink/${name}`, text]),
            ),
          },
        }),
        "main.ts": USES_PEN,
      };
      await expect(writeTexts(files)).rejects.toThrow(
        /\/node_modules\/pen\/dist\/node_modules\/ink is in the built app, but it has no package\.json with a name and a version, .+ ask Moni\./,
      );
    },
  );
});
