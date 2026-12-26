// What Android shows until the page is drawn, as it lies in the Android app, beside the drawing it comes from and the page after it.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Shape } from "./browser/read-shapes.ts";
import { START_FILE, writeStart } from "./write-start.ts";

const read = (path: string): string =>
  readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");

const IN_PLACE = { x: 0, y: 0, turned: 0, wide: 1, high: 1 };
const LEAF: Shape = {
  path: "M0 0L9 9Z",
  place: IN_PLACE,
  box: { x: 0, y: 0, width: 10, height: 20 },
  opacity: 1,
  fill: "#A65C3C",
  stroke: "none",
  strokeWidth: 0,
};

describe("the start of the Android app", () => {
  it("writes a colour as Android reads it, and leaves a shape where it lies", () => {
    expect(writeStart([LEAF], {})).toContain(
      '<path android:pathData="M0 0L9 9Z" android:fillColor="#FFA65C3C" />',
    );
  });

  it("writes a gradient with how much each of its colours covers", () => {
    const stops = [
      { at: 0, colour: "rgb(255, 255, 255)", opacity: 1 },
      { at: 1, colour: "rgb(0, 0, 0)", opacity: 0 },
    ];
    const skin = { x: 0.5, y: 0.1, radius: 0.6, stops, isOfSheet: false };
    const drawn = writeStart([{ ...LEAF, fill: "url(#skin)" }], { skin });
    expect(drawn).toContain('android:centerX="5" android:centerY="2" android:gradientRadius="9"');
    expect(drawn).toContain('<item android:color="#FFFFFFFF" android:offset="0" />');
    expect(drawn).toContain('<item android:color="#00000000" android:offset="1" />');
  });

  it("puts a shape that was moved, turned and squeezed into a group", () => {
    const place = { x: 5, y: 6, turned: 30, wide: 2, high: 1.5 };
    expect(writeStart([{ ...LEAF, place }], {})).toContain(
      '<group android:translateX="5" android:translateY="6" android:rotation="30" android:scaleX="2" android:scaleY="1.5">',
    );
  });

  it("stops at a colour or a gradient that it cannot read, instead of drawing another one", () => {
    expect(() => writeStart([{ ...LEAF, fill: "tomato" }], {})).toThrow("tomato");
    expect(() => writeStart([{ ...LEAF, fill: "url(#line)" }], {})).toThrow("line");
  });

  it("rocks as far and as fast as the page that comes after it", () => {
    const page = read("app/src/shell/motion/start-scene.css");
    const [, seconds] = /animation: start-rocks ([\d.]+)s/.exec(page) ?? [];
    const [, turned] = /rotate\(([\d.]+)deg\)/.exec(page) ?? [];
    const android = read(START_FILE);
    expect(android).toContain(`android:duration="${String(Number(seconds) * 1000)}"`);
    expect(android).toContain(`android:valueTo="${String(Number(turned))}"`);
  });

  it("has every shape of the drawing but the letters of its sleep", () => {
    const drawing = read("app/src/features/companion/pictures/hedgehog-curled.svg");
    const shapes = drawing
      .replace(/<g[^>]*paint-order.*?<\/g>/s, "")
      .match(/<(path|ellipse|circle)\b/g);
    expect(read(START_FILE).match(/<path /g)).toHaveLength(shapes?.length ?? 0);
  });
});
