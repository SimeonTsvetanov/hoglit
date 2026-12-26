// The icons as they lie in app/public, beside what the manifest and the page say about them.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ANDROID_LAYER, DRAWING, ICONS } from "./icons.ts";

const read = (path: string): Buffer => readFileSync(new URL(`../../app/${path}`, import.meta.url));

/** The head of a PNG file says how large the picture is, and whether it can let something shine through. */
function readHead(picture: Buffer) {
  const OPAQUE = 2; // colour type 2 is red, green and blue; 6 adds the transparency
  return {
    kind: picture.toString("latin1", 1, 4),
    width: picture.readUInt32BE(16),
    height: picture.readUInt32BE(20),
    corners: picture.readUInt8(25) === OPAQUE ? "full" : "round",
  };
}

describe("the icons", () => {
  it.each(ICONS)("$file is a PNG of its size, with its corners", ({ file, size, corners }) => {
    expect(readHead(read(`public/icons/${file}`))).toEqual({
      kind: "PNG",
      width: size,
      height: size,
      corners,
    });
  });

  it("have a layer for the Android app, with the ground up to its edges", () => {
    const { file, size, corners } = ANDROID_LAYER;
    expect(readHead(readFileSync(new URL(`../../${file}`, import.meta.url)))).toEqual({
      kind: "PNG",
      width: size,
      height: size,
      corners,
    });
  });

  it("are named where a phone looks for them, and nowhere else", () => {
    const manifest: unknown = JSON.parse(read("public/manifest.webmanifest").toString());
    expect(manifest).toMatchObject({
      icons: [
        {
          src: `/icon.svg?${String(DRAWING)}`,
          sizes: "any",
          type: "image/svg+xml",
          purpose: "any",
        },
        ...ICONS.filter(({ namedIn }) => namedIn === "manifest").map(({ file, size, corners }) => ({
          src: `/icons/${file}?${String(DRAWING)}`,
          sizes: `${String(size)}x${String(size)}`,
          type: "image/png",
          purpose: corners === "full" ? "maskable" : "any",
        })),
      ],
    });
    const links = read("index.html")
      .toString()
      .match(/<link rel="apple-touch-icon"[^>]*>/g);
    expect(links).toEqual(
      ICONS.filter(({ namedIn }) => namedIn === "page").map(
        ({ file }) => `<link rel="apple-touch-icon" href="/icons/${file}" />`,
      ),
    );
  });
});
