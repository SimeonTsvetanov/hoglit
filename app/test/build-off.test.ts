// The first test is the check itself; the others prove on made-up apps that it would find something.
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, onTestFinished } from "vitest";
import { MODULES } from "../src/modules.ts";
import { findBuildOffProblems } from "./build-off.ts";

describe("the built files of the app", () => {
  it("hold nothing of a module that is not in MODULES", async () => {
    const root = fileURLToPath(new URL("../..", import.meta.url));
    expect(await findBuildOffProblems({ root, modules: MODULES })).toEqual([]);
  });
});

describe("findBuildOffProblems", () => {
  const NOTES = "app/src/features/notes";
  const ENTRY = "app/src/main.ts";

  /** Writes a small repository into a folder that is removed after the test, and returns the folder. */
  function writeRepository(files: Readonly<Record<string, string>>): string {
    // The real path, because the build names its files by it and a temporary folder can be a link.
    const root = realpathSync(mkdtempSync(join(tmpdir(), "build-off-")));
    onTestFinished(() => {
      rmSync(root, { recursive: true });
    });
    const page = '<!doctype html><script type="module" src="/src/main.ts"></script>';
    for (const [path, text] of Object.entries({ "app/index.html": page, ...files })) {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), text);
    }
    return root;
  }

  /** An app whose entry is the given text, beside the made-up module `feature.notes`. */
  const writeAppWithNotes = (entry: string): string =>
    writeRepository({
      [ENTRY]: entry,
      [`${NOTES}/module.ts`]: 'export const notes = { id: "feature.notes" };',
      [`${NOTES}/index.ts`]: 'export { notes } from "./module.ts"; export const text = "note";',
      [`${NOTES}/notes.css`]: "p { color: red }",
      [`${NOTES}/look.module.css`]: ".pen { color: red }",
      [`${NOTES}/worker.ts`]: "postMessage(1);",
      [`${NOTES}/pen.svg`]: "<svg/>",
      "app/src/imports.css": '@import "./features/notes/notes.css";',
      "app/src/shows.css": "p { background: url(./features/notes/pen.svg) }",
    });

  it.each([
    ["an import", "index.ts", 'import { text } from "./features/notes/index.ts"; alert(text);'],
    ["a later import", "index.ts", 'void import("./features/notes/index.ts");'],
    ["the import of a style file", "notes.css", 'import "./features/notes/notes.css";'],
    [
      "the text of a style file",
      "notes.css",
      'import look from "./features/notes/notes.css?inline"; alert(look);',
    ],
    ["a style file that imports its own", "notes.css", 'import "./imports.css";'],
    ["a picture in a style file", "pen.svg", 'import "./shows.css";'],
    [
      "the address of a file",
      "pen.svg",
      'alert(new URL("./features/notes/pen.svg", import.meta.url));',
    ],
    [
      "a worker",
      "worker.ts",
      'new Worker(new URL("./features/notes/worker.ts", import.meta.url), { type: "module" });',
    ],
    [
      "an import that says how",
      "worker.ts",
      'import Work from "./features/notes/worker.ts?worker"; new Work();',
    ],
  ])("finds a module that is not listed but comes in through %s", async (_, file, entry) => {
    const root = writeAppWithNotes(entry);
    const problems = await findBuildOffProblems({ root, modules: [{ id: "feature.stats" }] });
    const problem =
      `${NOTES}/${file} is in the built files, but feature.notes is not in the module list. ` +
      "Add the manifest of feature.notes to MODULES in app/src/modules.ts, " +
      "or remove what brings this file into the app.";
    expect(problems.filter((found) => found.startsWith(`${NOTES}/${file}`))).toEqual([problem]);
    expect(await findBuildOffProblems({ root, modules: [{ id: "feature.notes" }] })).toEqual([]);
  });

  it("finds a module that is not listed but comes in through any style in the page", async () => {
    const root = writeRepository({
      "app/index.html":
        '<!doctype html><script type="module" src="/src/main.ts"></script>' +
        '<style>@import "./src/features/notes/notes.css";</style>' +
        '<style>@import "./src/features/notes/print.css";</style>',
      [ENTRY]: "alert(1);",
      [`${NOTES}/module.ts`]: 'export const notes = { id: "feature.notes" };',
      [`${NOTES}/notes.css`]: "p { color: red }",
      [`${NOTES}/print.css`]: "p { color: black }",
    });
    const problems = await findBuildOffProblems({ root, modules: [] });
    expect(problems.map((problem) => problem.split(" ")[0]).sort()).toEqual([
      `${NOTES}/notes.css`,
      `${NOTES}/print.css`,
    ]);
  });

  it.each([
    ["is only in the repository", "alert(1);"],
    ["gives only a type", 'import type { Text } from "./features/notes/index.ts"; alert(1);'],
    [
      "is imported only while developing",
      'if (import.meta.env.DEV) void import("./features/notes/index.ts");',
    ],
    [
      "gives a style that is used only while developing",
      'import look from "./features/notes/look.module.css"; if (import.meta.env.DEV) alert(look.pen);',
    ],
  ])("is content with a module that is not listed and %s", async (_, entry) => {
    expect(await findBuildOffProblems({ root: writeAppWithNotes(entry), modules: [] })).toEqual([]);
  });

  it("looks into every layer except core, whose rules are imported directly", async () => {
    const folders = {
      "core.text": "packages/core/src/text",
      "platform.files": "packages/platform/src/files",
      "engine.epub": "packages/engines/src/formats/epub",
      "shell.look": "app/src/shell/look",
      "edge.relay": "edge/src/relay",
    };
    const root = writeRepository({
      [ENTRY]: Object.values(folders)
        .map((folder) => `void import("../../${folder}/module.ts");`)
        .join("\n"),
      ...Object.fromEntries(
        Object.entries(folders).map(([id, folder]) => [
          `${folder}/module.ts`,
          `export const manifest = { id: "${id}" };`,
        ]),
      ),
    });
    const problems = await findBuildOffProblems({ root, modules: [] });
    expect(problems.map((problem) => problem.split(" ")[0])).toEqual(
      expect.arrayContaining([
        "packages/platform/src/files/module.ts",
        "packages/engines/src/formats/epub/module.ts",
        "app/src/shell/look/module.ts",
        "edge/src/relay/module.ts",
      ]),
    );
    expect(problems).toHaveLength(4);
    // The server is another program, so to list its module is no repair.
    expect(problems).toContain(
      "edge/src/relay/module.ts is in the built files, but edge.relay belongs to the server. " +
        "Remove what brings this file into the app.",
    );
  });

  it("does not take a folder for another one whose name only begins the same", async () => {
    const root = writeRepository({
      [ENTRY]: 'import { profile } from "./features/profile/module.ts"; alert(profile.id);',
      "app/src/features/pro/module.ts": 'export const pro = { id: "feature.pro" };',
      "app/src/features/profile/module.ts": 'export const profile = { id: "feature.profile" };',
    });
    expect(await findBuildOffProblems({ root, modules: [{ id: "feature.profile" }] })).toEqual([]);
  });

  it.each([
    ["nothing", "export {};"],
    ["a port too", 'export const port = { id: "platform.x" }, x = { id: "feature.x" };'],
  ])("refuses a module.ts that exports %s, because the id is not certain", async (_, text) => {
    const root = writeRepository({ [ENTRY]: "alert(1);", [`${NOTES}/module.ts`]: text });
    await expect(findBuildOffProblems({ root, modules: [] })).rejects.toThrow(
      `${NOTES}/module.ts has to export one manifest and nothing else that has an id. ` +
        "Write the manifest there with defineModule, and move the rest to a file of its own.",
    );
  });
});
