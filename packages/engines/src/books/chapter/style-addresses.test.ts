import { describe, expect, it } from "vitest";
import { freeOfAddresses } from "./style-addresses.ts";

/** Writes each letter of a name in the longest way there is: `\000072 `. */
const byNumber = (name: string): string =>
  name.replaceAll(/./g, (letter) => `\\${letter.charCodeAt(0).toString(16).padStart(6, "0")} `);

describe("freeOfAddresses", () => {
  it.each([
    ["without quotes", "a{b:url(x.png) 0}", "a{b:none 0}"],
    ["in quotes, with a bracket in them", 'a{b:URL( "x)y" )}', "a{b:none}"],
    ["with a quote in it", "a{b:url(it's.png)} c{d:e}", "a{b:none} c{d:e}"],
    ["behind a name written by number", String.raw`a{b:u\72 l(x)}`, "a{b:none}"],
    [
      "behind the longest name, all written by number",
      `a{b:${byNumber("-webkit-image-set")}("x")}`,
      "a{b:none}",
    ],
    ["behind a name with a mark", String.raw`a{b:\url(x)}`, "a{b:none}"],
    ["in a set of pictures", 'a{b:image-set("x" 1x, url(y) 2x)}', "a{b:none}"],
    ["in the functions of a draft", 'a{b:src("x") image("x")}', "a{b:none none}"],
    ["in a set under its old name", 'a{b:-webkit-image-set("x" 1x)}', "a{b:none}"],
    ["behind the mark of an old comment", "a{b:<!--url(x)-->url(y)}", "a{b:<!--none-->none}"],
    ["behind a mark that ends a name", "a{b:c\\\nurl(x)}", "a{b:c\\\nnone}"],
    ["behind a quote whose line goes on", "a{b:'\\c\n 'url(x) ''}", "a{b:'\\c\n 'none ''}"],
    ["that nobody ends", "a{b:url(x", "a{b:none"],
  ])("puts none in the place of an address %s", (_, css, expected) => {
    expect(freeOfAddresses(css)).toEqual({ css: expected, imports: [] });
  });

  it.each([
    ["words in quotes", 'a::before{content:"url(x) @import"}'],
    ["a name that only ends like one", "a{b:my-url(x)} #url{}"],
    ["what an escape writes", String.raw`.a\:b{content:"\201c"}`],
    ["rules for a screen", "@media (min-width:1em){a{b:c}}"],
  ])("leaves %s as it is", (_, css) => {
    expect(freeOfAddresses(css).css).toBe(css);
  });

  it("leaves out the rules that name an address without a use for it, or an encoding", () => {
    const css = '@charset "x";@namespace e "http://x";b{}';
    expect(freeOfAddresses(css)).toEqual({ css: "  b{}", imports: [] });
  });

  it.each([
    ["address around a comment", "a{b:u/* x */rl(x)}", "a{b:u rl(x)}"],
    ["address around a rule that goes", "a{b:u@import x;rl(y)}", "a{b:u rl(y)}"],
    ["rule around one that goes", "@@import x;import 'y';", "@ import 'y';"],
  ])("makes no %s out of its two halves", (_, css, expected) => {
    expect(freeOfAddresses(css).css).toBe(expected);
  });

  it.each([
    ['@import "a.css";b{}', "a.css", ""],
    ["@import url(a.css) print;b{}", "a.css", "print"],
    [String.raw`@\69mport 'a.css' ;b{}`, "a.css", ""],
  ])("takes %s out, and says what it wanted", (css, address, media) => {
    expect(freeOfAddresses(css)).toEqual({ css: " b{}", imports: [{ address, media }] });
  });

  it.each(["url(", "@import ", '"', "/*", "image(", "\\", "u\\72 "])(
    "reads a long row of %s in a moment",
    (piece) => {
      const start = performance.now();
      freeOfAddresses(piece.repeat(200_000));
      expect(performance.now() - start).toBeLessThan(5000);
    },
  );

  // A pattern for the whole of such a part throws, because it remembers a choice for each character or each mark.
  describe.each([
    ["characters", "x".repeat(10_000_000)],
    ["characters and marks", String.raw`x\z`.repeat(4_000_000)],
  ])("bears ten million %s", (_, long) => {
    it.each([
      ["in an address", `a{b:url(${long})}c{}`, "a{b:none}c{}"],
      ["in an address in quotes", `a{b:url("${long}")}c{}`, "a{b:none}c{}"],
      ["in a text", `a{b:'${long}'}c{}`, `a{b:'${long}'}c{}`],
      ["in a name", `${long}{}`, `${long}{}`],
    ])("%s", (_place, css, expected) => {
      // Not `toBe`, which would print both of them.
      expect(freeOfAddresses(css).css === expected).toBe(true);
    });
  });
});
