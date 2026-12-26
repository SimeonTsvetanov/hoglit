// How the build sets apart what is kept when it is first used, and when it stops. What the service worker does with these
// parts: later-parts.test.ts.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { keepLater } from "../build/later-parts.ts";
import { addServiceWorker } from "../build/offline.ts";
import { buildInMemory, SMALLEST_APP } from "./build-app.ts";
import { buildWorker, makeHeavy, runWorker } from "./made-up-device.ts";
import { writeMadeUpFiles } from "./made-up-files.ts";

const LATIN = "public/fonts/latin.woff2";
/** An app with a font of two files, and a page beside it. */
const FILES = {
  [LATIN]: "latin",
  "public/fonts/cyrillic.woff2": "cyrillic",
  "public/terms/index.html": "A page",
};
const PARTS = [
  keepLater({ name: "font", files: /^\/fonts\// }),
  keepLater({ name: "terms", files: /^\/terms\// }),
];

describe("the build", () => {
  it("gives another build another name also when only a later part differs", async () => {
    const nameOf = async (files: Readonly<Record<string, string>>): Promise<string | undefined> => {
      const { stores, send } = runWorker(await buildWorker(files, PARTS));
      await send("install");
      return [...stores.keys()][0];
    };
    expect(await nameOf({ ...FILES, [LATIN]: "new" })).not.toBe(await nameOf(FILES));
  });

  it("weighs a later part apart from the first visit", async () => {
    const files = { ...FILES, [LATIN]: makeHeavy(4700) };
    await expect(buildWorker(files, PARTS)).resolves.toBeTruthy();
  });

  it("stops when the later parts are too heavy together, and names the heaviest file first", async () => {
    // Each of the two is below the limit.
    const files = {
      ...FILES,
      [LATIN]: makeHeavy(18_000),
      "public/terms/index.html": makeHeavy(17_900),
    };
    await expect(buildWorker(files, PARTS)).rejects.toThrow(
      /first used weigh 2\d\d\d\.\d KB, more than 2360\.0 KB\. The heaviest: \/fonts\/latin\.woff2 1\d\d\d\.\d KB, .*leave one out/,
    );
  });

  it("stops at a part that fits no file", async () => {
    const parts = [keepLater({ name: "font", files: /^\/letters\// })];
    await expect(buildWorker(FILES, parts)).rejects.toThrow(
      /The part "font" .* no built file fits \/\^\\\/letters\\\/\/\. Correct the pattern/,
    );
  });

  it("stops at a file that is in two parts", async () => {
    const parts = [...PARTS, keepLater({ name: "latin", files: /latin/ })];
    await expect(buildWorker(FILES, parts)).rejects.toThrow(
      '/fonts/latin.woff2 belongs to more than one part that is kept when it is first used: "font" and "latin".',
    );
  });

  it("stops at two parts with one name, and at a name that the worker could not tell from another", async () => {
    const twice = [...PARTS, keepLater({ name: "font", files: /pen/ })];
    await expect(buildWorker(FILES, twice)).rejects.toThrow(
      'Two later parts are named "font". Give each `keepLater` a name of its own.',
    );
    const wrong = [keepLater({ name: "font:lora", files: /fonts/ })];
    await expect(buildWorker(FILES, wrong)).rejects.toThrow(
      '"font:lora" cannot be the name of a later part. Give `keepLater` one of small letters',
    );
  });

  it.each([/^\/fonts\//g, /\/fonts\//y])(
    "finds every file of a part, also with %s",
    async (files) => {
      const worker = await buildWorker(FILES, [keepLater({ name: "font", files })]);
      const { stores, send } = runWorker(worker);
      await send("install");
      const kept = [...stores.values()].flatMap((store) => [...store.kept.keys()]);
      expect(kept.filter((url) => url.includes("fonts"))).toEqual([]);
    },
  );

  it("leaves out a part that only a sleeping module loads", async () => {
    const files = {
      "main.ts": 'void import("./asleep/part.ts");',
      "asleep/part.ts": "document.title = 'asleep';",
    };
    const root = writeMadeUpFiles({ ...SMALLEST_APP, ...files });
    const built = await buildInMemory({
      root,
      configFile: false,
      plugins: [
        keepLater({ name: "asleep", files: /^\/assets\/part-/ }),
        addServiceWorker([join(root, "asleep")]),
      ],
    });
    expect([...built.keys()]).toContainEqual(expect.stringMatching(/^assets\/part-/));
    expect(built.get("service-worker.js")).not.toMatch(/asleep|assets\/part-/);
  });
});

describe("the build stops when something cannot do without a file of a part", () => {
  const SHARED = {
    "part.ts": 'import { shared } from "./shared.ts"; shared("part");',
    "other.ts": 'import { shared } from "./shared.ts"; shared("other");',
    "shared.ts": "export const shared = (text) => { document.title = text; };",
    "main.ts": 'void import("./part.ts"); void import("./other.ts");',
  };
  const partOf = (files: RegExp) => [keepLater({ name: "part", files })];

  it("such as a script that another one imports", async () => {
    await expect(buildWorker(SHARED, partOf(/^\/assets\/shared-/))).rejects.toThrow(
      /assets\/(part|other)-.*\.js cannot do without \/assets\/shared-.*\.js, which is kept only with the part "part"\. Import/,
    );
  });

  it("but not when all of them are in it, or when it is loaded later", async () => {
    const all = partOf(/^\/assets\/(part|other|shared)-/);
    await expect(buildWorker(SHARED, all)).resolves.toBeTruthy();
  });

  it("but not when a later part needs what comes for everybody", async () => {
    const [part, shared] = [/^\/assets\/(part|other)-/, /^\/assets\/shared-/];
    const forEverybody = keepLater({ name: "shared", files: shared, isForEverybody: true });
    await expect(buildWorker(SHARED, [...partOf(part), forEverybody])).resolves.toBeTruthy();
    // The app itself may not: it has to open without a connection right after the first visit.
    await expect(buildWorker(SHARED, [forEverybody])).rejects.toThrow(/cannot do without/);
  });

  it("such as the style of a script", async () => {
    const files = {
      "main.ts": 'void import("./part.ts");',
      "part.ts": 'import "./part.css"; document.title = "part";',
      "part.css": "p { margin: 0 }",
    };
    await expect(buildWorker(files, partOf(/\.css$/))).rejects.toThrow(
      /assets\/part-.*\.js cannot do without \/assets\/part-.*\.css, /,
    );
    await expect(buildWorker(files, partOf(/^\/assets\/part-/))).resolves.toBeTruthy();
  });

  it("such as the style of a page", async () => {
    const files = {
      "index.html": '<!doctype html><head><link rel="stylesheet" href="/page.css" /></head>',
      "page.css": "p { margin: 0 }",
    };
    await expect(buildWorker(files, partOf(/\.css$/))).rejects.toThrow(
      /index\.html cannot do without \/assets\/index-.*\.css, /,
    );
  });
});
