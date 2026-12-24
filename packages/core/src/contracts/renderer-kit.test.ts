// The test of the kit itself: it has to catch what it promises to catch. The real renderer runs it in a browser.
import { describe, expect, it } from "vitest";
import { listBrokenPromises } from "./test/list-broken-promises.ts";
import { BROKEN_RENDERERS } from "./test/broken-renderers.ts";
import { createSlateBench } from "./test/made-up-renderer.ts";
import { RENDERER_KIT } from "./test/renderer-kit.ts";

describe("the renderer kit", () => {
  it.each(RENDERER_KIT)("accepts a renderer that $promise", async ({ run }) => {
    await expect(run(createSlateBench())).resolves.toBeUndefined();
  });

  it.each(BROKEN_RENDERERS)("catches a renderer that $fault", async ({ bench, breaks }) => {
    expect(await listBrokenPromises(RENDERER_KIT, bench)).toEqual(breaks);
  });

  it("has no promise that no broken renderer breaks, and says each once", () => {
    const promises = RENDERER_KIT.map(({ promise }) => promise);
    expect(new Set(BROKEN_RENDERERS.flatMap(({ breaks }) => breaks))).toEqual(new Set(promises));
    expect(new Set(promises).size).toBe(promises.length);
  });
});
