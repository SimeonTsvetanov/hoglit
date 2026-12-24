import { describe, expect, it } from "vitest";
import { createMemoryFiles } from "./memory-files.ts";
import { STORED_FILES_KIT } from "./test/kit.ts";
import { sourceOf } from "./test/made-up-files.ts";
import { createMemoryFilesBench } from "./test/memory-files-bench.ts";

describe("the memory body for files", () => {
  it.each(STORED_FILES_KIT)("$promise", ({ run }) => run(createMemoryFilesBench()));

  it("gives every body a disk of its own when none is handed over", async () => {
    await createMemoryFiles().keep(sourceOf(new Uint8Array([1, 2, 3])));
    expect(await createMemoryFiles().list()).toEqual({ ok: true, value: [] });
  });
});
