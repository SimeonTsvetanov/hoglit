// Run in a Node of its own, as the scripts are: Vitest loads files its own way and would hide what Node cannot read.
import { execFile } from "node:child_process";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import { writeMadeUpFiles } from "../../app/test/made-up-files.ts";

const run = promisify(execFile);
const LOADER = new URL("load-app-code.ts", import.meta.url).href;

/** What a `.tsx` file needs beside it: the part of React that JSX is translated to. */
const REACT = {
  "node_modules/react/package.json":
    '{ "type": "module", "exports": { "./jsx-runtime": "./jsx-runtime.js" } }',
  "node_modules/react/jsx-runtime.js": "export const jsx = (type, props) => ({ type, ...props });",
};

/** Imports `part.tsx` in a new Node after so many calls of `loadTsxFiles`, and returns what its `draw` gives. */
async function drawAfter(calls: number, files: Readonly<Record<string, string>>): Promise<unknown> {
  const folder = writeMadeUpFiles({ ...REACT, ...files });
  const code = `
    import { loadTsxFiles } from ${JSON.stringify(LOADER)};
    ${"loadTsxFiles();".repeat(calls)}
    const { draw } = await import(${JSON.stringify(pathToFileURL(join(folder, "part.tsx")).href)});
    console.log(JSON.stringify(draw("Shelf")));`;
  const { stdout } = await run(process.execPath, ["--input-type=module", "-e", code]);
  return JSON.parse(stdout);
}

const PART = "export const draw = (title: string): unknown => <p>{title}</p>;";

describe("loadTsxFiles", () => {
  it.each([1, 2])("teaches Node to load a .tsx file, called %i times", async (calls) => {
    expect(await drawAfter(calls, { "part.tsx": PART })).toEqual({ type: "p", children: "Shelf" });
  });

  it("is needed: Node alone cannot", async () => {
    await expect(drawAfter(0, { "part.tsx": PART })).rejects.toThrow('extension ".tsx"');
  });

  it("leaves a style file unreadable, so that a door which imports one is noticed", async () => {
    const files = { "part.tsx": `import "./part.css"; ${PART}`, "part.css": "p { margin: 0 }" };
    await expect(drawAfter(1, files)).rejects.toThrow('extension ".css"');
  });
});
