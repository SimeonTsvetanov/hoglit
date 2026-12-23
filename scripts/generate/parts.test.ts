import { describe, expect, it } from "vitest";
import { markdownBlock, putBlock } from "./parts.ts";

const BLOCK = markdownBlock("waves", "new");

describe("putBlock", () => {
  it("replaces what is between the marks and nothing around it", () => {
    const text = "before\n<!-- gen:waves -->\nold\nold\n<!-- /gen:waves -->\nafter\n";

    expect(putBlock("page.md", text, BLOCK)).toBe(
      "before\n<!-- gen:waves -->\nnew\n<!-- /gen:waves -->\nafter\n",
    );
  });

  it.each([
    "",
    "<!-- gen:waves -->",
    "<!-- /gen:waves -->",
    "<!-- /gen:waves -->\n<!-- gen:waves -->",
  ])("refuses a page without both marks in this order: %j", (text) => {
    expect(() => putBlock("page.md", text, BLOCK)).toThrow(
      "page.md has no place for a generated block: write <!-- gen:waves -->",
    );
  });
});
