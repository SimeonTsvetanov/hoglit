// Core knows no browser, so it cannot show that its type for bytes fits one. Here, where the engines are, it has to:
// `pnpm typecheck` stops when a picture or a font of the sockets is no longer what a browser takes.
import type { PageFontFile, Picture } from "@app/core/contracts";
import { describe, expect, expectTypeOf, it } from "vitest";

describe("the bytes of the engine sockets", () => {
  it("are taken by a browser as they are, for a picture and for a font", () => {
    const picture: Picture = { bytes: Uint8Array.of(1, 2, 3), mediaType: "image/png" };
    expect(new Blob([picture.bytes], { type: picture.mediaType }).size).toBe(3);
    expectTypeOf<PageFontFile["bytes"]>().toExtend<ConstructorParameters<typeof FontFace>[1]>();
  });
});
