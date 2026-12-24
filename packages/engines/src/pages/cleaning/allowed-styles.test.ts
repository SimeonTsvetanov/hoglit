import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { hasNoAddress } from "./allowed-styles.ts";

describe("hasNoAddress", () => {
  it.each([
    "red",
    "calc((100% - 2em) / 3)",
    "RGB(1, 2, 3)",
    "linear-gradient(to right, red, rgba(0, 0, 0, 0.5))",
    "url(#sky)",
    "url(#a.b)",
    "url(#фон)",
    'url( "#sky" ) red',
    '"(a) text"',
  ])("lets %s through", (value) => {
    expect(hasNoAddress(value)).toBe(true);
  });

  it.each([
    "url(https://hostile.invalid)",
    "URL('picture.png')",
    "", // what a browser gives for a value that it learns only on the page
    "url(#sky), url(https://hostile.invalid)",
    'url("#sky\') url(https://hostile.invalid/")',
    "u\\72l(https://hostile.invalid)",
    'image-set("https://hostile.invalid" 1x)',
    '-webkit-image-set("https://hostile.invalid" 1x)',
    "var(--address)",
    "env(address)",
    "attr(title)",
    "expression(x())",
  ])("refuses %s", (value) => {
    expect(hasNoAddress(value)).toBe(false);
  });

  it("refuses every function that it does not know, whatever stands around it", async () => {
    const around = fc.string().filter((text) => !text.endsWith("-") && !/\w$/.test(text));
    await fc.assert(
      fc.property(around, fc.string(), (before, after) => {
        expect(hasNoAddress(`${before}src(${after}`)).toBe(false);
      }),
    );
  });
});
