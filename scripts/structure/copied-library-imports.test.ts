// The rule "host folders" for the copied engine and the zip reader, with the real settings: who may import which part of
// them.
import { readFileSync } from "node:fs";
import { posix } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseConfig } from "./config.ts";
import { findBrokenRules, findFailuresExceptDeadFiles } from "./test/made-up-repository.ts";

/** Returns the names of the rules that one file breaks. */
const rulesBrokenBy = (path: string, code: string): readonly string[] =>
  findBrokenRules({ [path]: code });

describe("the host folders of the copied engine and the zip reader, in the real settings", () => {
  // The ZIPs of all formats for texts are opened there.
  const BOOKS = "packages/engines/src/books";
  // A ZIP of sound files is an audiobook (docs/SPEC.md S-029).
  const SOUNDS = "packages/engines/src/formats/audiofile";
  // A dictionary comes as a ZIP of its files.
  const DICTIONARY = "packages/engines/src/dictionary";
  const BACKUP = "packages/engines/src/backup";
  const EPUB = "packages/engines/src/formats/epub";
  const PAGES = "packages/engines/src/pages";
  const COPY = "packages/engines/src/vendor/foliate-js";
  const ZIP_READER = "@zip.js/zip.js/lib/zip-core-custom.js";
  const COMIC = "packages/engines/src/formats/comic";
  const UNPACKER = "packages/engines/src/vendor/libarchive/unpacker.js";
  const HOSTS = [
    { library: `${COPY}/paginator.js`, hosts: [PAGES] },
    { library: UNPACKER, hosts: [COMIC] },
    { library: ZIP_READER, hosts: [BACKUP, DICTIONARY, SOUNDS, BOOKS] },
  ];
  const SETTINGS = fileURLToPath(new URL("../../structure.config.json", import.meta.url));
  const FOLDERS = [
    ...[BACKUP, DICTIONARY, SOUNDS, BOOKS, PAGES],
    ...["packages/engines/src/formats/epub", COMIC, "packages/engines/src/speech"],
  ];

  /** Writes the import as a file in that folder would: a package by its name, a file by its path. */
  const addressFrom = (folder: string, library: string): string =>
    library.startsWith("@") ? library : posix.relative(folder, library);

  it.each(HOSTS)("only $hosts imports $library", ({ library, hosts }) => {
    const allowed = FOLDERS.filter((folder) => {
      const code = `import "${addressFrom(folder, library)}";`;
      return rulesBrokenBy(`${folder}/a.ts`, code).length === 0;
    });

    expect(allowed).toEqual(hosts);
  });

  it("open nothing else: no original, no part with an unpacker of its own, no further folder", () => {
    const { libraries } = parseConfig(readFileSync(SETTINGS, "utf8"));
    const open = [...libraries].filter(
      ([name]) =>
        name.startsWith("@zip.js/zip.js") || name.startsWith("packages/engines/src/vendor/"),
    );

    expect(new Map(open)).toEqual(new Map(HOSTS.map(({ library, hosts }) => [library, hosts])));
  });

  it.each([
    { name: "without its ending", code: 'import "../../vendor/foliate-js/paginator";' },
    { name: "for its types", code: 'import type {} from "../../vendor/foliate-js/paginator.js";' },
    { name: "later", code: 'void import("../../vendor/foliate-js/paginator.js");' },
    {
      name: "by its address",
      code: 'new URL("../../vendor/foliate-js/paginator.js", import.meta.url);',
    },
    {
      name: "through a file beside it",
      code: 'export { a } from "../../vendor/foliate-js/door.ts";',
    },
    { name: "with the whole folder", code: 'import.meta.glob("../../vendor/foliate-js/*.js");' },
  ])("no other import of it passes unseen: $name", ({ code }) => {
    expect(rulesBrokenBy(`${EPUB}/a.ts`, code)).toEqual(["host folders"]);
  });

  it.each([
    "../**/*.js",
    "../*/foliate-js/paginator.js",
    "../vendo?/foliate-js/*.js",
    "../[v]endor/foliate-js/*.js",
    "../{vendor,x}/foliate-js/paginator.js",
    "../@(vendor)/foliate-js/paginator.js",
    "../\\\\vendor/foliate-js/paginator.js",
    "../vendor/**/*.js",
  ])("no list over the folders around it passes either: %s", (pattern) => {
    const files = { [`${PAGES}/a.ts`]: `import.meta.glob("${pattern}");` };

    expect(findFailuresExceptDeadFiles(files)).toEqual([
      expect.stringMatching(/host folders — .*this list may reach the copied libraries in/),
    ]);
  });

  // These files belong to no layer, so no other rule would stop them.
  it.each([
    "../../*/engines/src/vendor/foliate-js/original/paginator.js",
    "../../**/paginator.js",
    "../../{packages,x}/engines/src/vendor/foliate-js/paginator.js",
  ])("no list that begins at the root passes in a file that starts the app: %s", (pattern) => {
    expect(rulesBrokenBy("app/src/main.web.ts", `import.meta.glob("${pattern}");`)).toEqual([
      "host folders",
    ]);
  });

  it("let a list name its own folder", () => {
    expect(rulesBrokenBy(`${PAGES}/a.ts`, 'import.meta.glob("../formats/*/a.ts");')).toEqual([]);
  });

  it.each([
    "@zip.js/zip.js",
    "@zip.js/zip.js/lib/zip-core.js",
    "@zip.js/zip.js/lib/zip-core-native.js",
  ])(
    "keep the parts of the zip package that bring an unpacker of their own out, even at home: %s",
    (address) => {
      expect(rulesBrokenBy(`${BOOKS}/a.ts`, `import "${address}";`)).toEqual(["host folders"]);
    },
  );

  it("hold behind a door of the package too", () => {
    const files = {
      "packages/engines/package.json": `{ "name": "@app/engines", "exports": { "./cut": "./src/vendor/foliate-js/paginator.js" } }`,
      "app/src/main.web.ts": 'import "@app/engines/cut";',
    };

    expect(findBrokenRules(files)).toEqual(["host folders"]);
  });

  it("say one thing about one mistake: a path into another package is for the rule about doors", () => {
    const code = 'import "../../packages/engines/src/vendor/foliate-js/paginator.js";';

    expect(rulesBrokenBy("app/src/main.web.ts", code)).toEqual(["package doors"]);
  });

  it("say nothing more about a path out of a layer, which is for the rule about layers", () => {
    const code = 'import "../../engines/src/vendor/foliate-js/paginator.js";';

    expect(rulesBrokenBy("packages/core/src/a.ts", code)).toEqual(["layer boundaries"]);
  });

  it("leave the files of the library alone, which import each other", () => {
    expect(rulesBrokenBy(`${COPY}/original/paginator.js`, "import './other.js'")).toEqual([]);
  });

  it("ask who may import a library that was copied since", () => {
    const [line] = findFailuresExceptDeadFiles({
      [`${PAGES}/a.ts`]: 'import "../vendor/pen/pen.js";',
    });

    expect(line).toContain(
      "nobody has decided who may import packages/engines/src/vendor/pen/pen.js",
    );
  });
});
