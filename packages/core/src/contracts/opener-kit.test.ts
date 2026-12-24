// The test of the kit itself: it has to catch what it promises to catch. Real engines run it on their own files.
import { describe, expect, it } from "vitest";
import type { BookOpener } from "./book-opener.ts";
import { BROKEN_OPENERS } from "./test/broken-openers.ts";
import { listBrokenPromises } from "./test/list-broken-promises.ts";
import { createTaleBench } from "./test/made-up-opener.ts";
import { loadTextOpener, OPENER_KIT } from "./test/opener-kit.ts";
import type { Publication } from "./publication.ts";

describe("the opener kit", () => {
  it.each(OPENER_KIT)("accepts an engine that $promise", async ({ run }) => {
    await expect(run(createTaleBench())).resolves.toBeUndefined();
  });

  it.each(BROKEN_OPENERS)("catches an engine that $fault", async ({ bench, breaks }) => {
    expect(await listBrokenPromises(OPENER_KIT, bench)).toEqual(breaks);
  });

  it("closes every book that it opens", async () => {
    const { opens } = createTaleBench();
    const { open } = await loadTextOpener(opens);
    const stillOpen = new Set<Publication>();
    const watched: BookOpener["open"] = async (file) => {
      const opened = await open(file);
      if (!opened.ok) return opened;
      const { close } = opened.value;
      const book: Publication = {
        ...opened.value,
        close: () => {
          stillOpen.delete(book);
          close();
        },
      };
      stillOpen.add(book);
      return { ok: true, value: book };
    };
    const opener = () => Promise.resolve({ open: watched });
    expect(await listBrokenPromises(OPENER_KIT, createTaleBench({ opener }))).toEqual([]);
    expect(stillOpen.size).toBe(0);
  });

  it("has no promise that no broken engine breaks, and says each once", () => {
    const promises = OPENER_KIT.map(({ promise }) => promise);
    expect(new Set(BROKEN_OPENERS.flatMap(({ breaks }) => breaks))).toEqual(new Set(promises));
    expect(new Set(promises).size).toBe(promises.length);
  });
});
