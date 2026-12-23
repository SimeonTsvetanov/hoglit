// A folder of made-up files, for tests that build a small app.
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { onTestFinished } from "vitest";

/** Writes the files, path → text, into a folder that is removed after the test, and returns the folder. */
export function writeMadeUpFiles(files: Readonly<Record<string, string>>): string {
  // The real path, because the build names its files by it and a temporary folder can be a link.
  const root = realpathSync(mkdtempSync(join(tmpdir(), "made-up-")));
  onTestFinished(() => {
    rmSync(root, { recursive: true });
  });
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}
