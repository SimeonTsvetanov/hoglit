import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { isNestedTooDeep } from "./nesting-depth.ts";

const LEVELS = 20_000;

describe("isNestedTooDeep", () => {
  it.each([
    [
      "is long and flat",
      "@media all { p { color: rgb(1, 2, 3) } a[href]:not(.b) { top: 0 } }\n".repeat(LEVELS),
    ],
    [
      "has brackets that mean nothing",
      `p { content: "{\\"(" } /* { */ q { content: '[' } `.repeat(LEVELS),
    ],
    ["has them in an address", "p { background: url(a{(b.png) } ".repeat(LEVELS)],
    ["escapes them in a name", ".w-\\[1\\(2\\{ { top: 0 } ".repeat(LEVELS)],
    ["goes on in the next line after a number", 'p { content: "\\7\n" } '.repeat(LEVELS)],
    ["hides a letter where no bracket follows", '.a\\:b:not(.c) { content: "\\201C (" } '],
    ["has a name in Cyrillic", ".глава:not(.c) { top: 0 } "],
    ["brings a font of 16 MB", `@font-face{src:url(data:font/ttf;base64,${"a".repeat(16e6)})}`],
    ["brings it in quotes", `@font-face{src:url("data:font/ttf;base64,${"a".repeat(16e6)}")}`],
    [
      "brings it in single quotes",
      `@font-face{src:url('data:font/ttf;base64,${"a".repeat(16e6)}')}`,
    ],
  ])("bears a sheet that %s", (_, sheet) => {
    expect(isNestedTooDeep(sheet)).toBe(false);
  });

  // Each of the later ones closes a level only for somebody who does not read as the browser does.
  it.each([
    ["rules", "p{color:red;"],
    ["conditions", "@media all{"],
    ["names", ":not(p"],
    ["a comment", "p{/*}*/"],
    ["a text", 'p{a:"}";'],
    ["a text that ends with its line", 'p{a:"}\r'],
    ["a text over two lines", 'p{a:"\\\r\n}";'],
    ["a text over two lines, after a number", 'p{a:"\\7\n}/*"*/;'],
    ["a text in single quotes over two lines", "p{a:'\\000041\r\n}/*'*/;"],
    ["other brackets", "p{a:(});"],
    ["an address", "p{a:url(});"],
    ["a comment that begins in an address", "p{a:url(/*);"],
    ["what only looks like an address", "p{a:my-url(/*)}*/);"],
    ["an escaped sign", "p{a:\\};"],
    ["an address with a hidden letter", "p{a:u\\72 l(/*);"],
    ["an address after an escaped letter", "p{a:\\72 url(/*);"],
    ["an address after an escaped sign", "p{a:\\;url(/*)}*/);"],
    ["an address after the sign NUL", "p{a:\0url(/*)}*/);"],
    ["an address after a colour", "p{a:#url(/*)}*/);"],
    ["an address after the beginning of a comment in HTML", "p{a:<!--url(/*);"],
    ["an address after a sign that may belong to its name", "p{a:×url(/*);"],
    ["an address that begins with a no-break space", 'p{a:url(\u00a0"/*);'],
    ["an address that begins with a vertical tab", 'p{a:url(\v"/*);'],
  ])("finds the depth behind %s", (_, level) => {
    expect(isNestedTooDeep(level.repeat(LEVELS))).toBe(true);
  });

  it("allows ten levels and not one more, whatever is closed again between them", async () => {
    await fc.assert(
      fc.property(fc.nat(15), fc.nat(5), (depth, closed) => {
        const sheet = `p{${"q{}".repeat(closed)}`.repeat(depth);
        expect(isNestedTooDeep(sheet)).toBe(depth + Math.min(closed, 1) > 10 && depth > 0);
      }),
    );
  });
});
