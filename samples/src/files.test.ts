import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it, onTestFinished } from "vitest";
import { listPaths } from "./files.ts";

const PACKAGE = fileURLToPath(new URL("..", import.meta.url));

it("overlooks no hidden file, except the one that Git ignores", () => {
  const folder = mkdtempSync(join(tmpdir(), "shelf-"));
  onTestFinished(() => {
    rmSync(folder, { recursive: true });
  });
  mkdirSync(join(folder, ".stolen"));
  for (const path of ["b.txt", ".stolen/book.epub", ".other.epub", ".DS_Store"]) {
    writeFileSync(join(folder, path), "");
  }

  expect(listPaths(relative(PACKAGE, folder))).toEqual([
    ".other.epub",
    ".stolen/book.epub",
    "b.txt",
  ]);
});
