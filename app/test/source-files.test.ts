// What comes in on which way is proved where it is used: licence-texts.test.ts and build-off.test.ts.
import { existsSync } from "node:fs";
import { basename } from "node:path";
import { expect, it } from "vitest";
import { collectSourceFiles } from "../build/source-files.ts";
import { buildMadeUpApp } from "./build-app.ts";

it("notes only files that exist, not the lines that Vite writes into the app by itself", async () => {
  const noted = new Set<string>();
  const built = await buildMadeUpApp({
    plugins: [collectSourceFiles(noted)],
    files: {
      "main.ts": 'void import("./later.ts");',
      "later.ts": 'import "./own.css"; alert(1);',
      "own.css": "p { order: 1 }",
    },
  });
  // Vite's own lines: they load a style file ahead of the script that needs it.
  expect([...built.values()].join("\n")).toContain("modulepreload");
  expect([...noted].filter((file) => !existsSync(file))).toEqual([]);
  expect([...noted].map((file) => basename(file)).sort()).toEqual([
    "index.html",
    "later.ts",
    "main.ts",
    "own.css",
  ]);
});
