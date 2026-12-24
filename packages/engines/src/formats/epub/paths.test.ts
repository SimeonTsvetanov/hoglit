import { describe, expect, it } from "vitest";
import { resolvePath } from "./paths.ts";

describe("resolvePath", () => {
  it.each([
    ["one.xhtml", "OEBPS/one.xhtml"],
    ["./text/one.xhtml", "OEBPS/text/one.xhtml"],
    ["../images/sea.png", "images/sea.png"],
    ["/images/sea.png", "images/sea.png"],
    ["text/chapter%201.xhtml", "OEBPS/text/chapter 1.xhtml"],
    ["100%.xhtml", "OEBPS/100%.xhtml"],
    ["one.xhtml#start?", "OEBPS/one.xhtml"],
    [" one.xhtml\n", "OEBPS/one.xhtml"],
    ["../../../etc/passwd", "etc/passwd"],
  ])("finds %s, written in OEBPS/book.opf", (address, path) => {
    expect(resolvePath("OEBPS/book.opf", address)).toBe(path);
  });

  it.each([
    "https://example.com/a.png",
    "//example.com/a.png",
    "data:image/png;base64,AA",
    "FILE:/a",
  ])("gives no path for %s, which leads out of the book", (address) => {
    expect(resolvePath("OEBPS/book.opf", address)).toBeUndefined();
  });
});
