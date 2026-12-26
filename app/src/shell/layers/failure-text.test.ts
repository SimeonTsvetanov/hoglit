// How the values of a failure stand in its texts. That every text has the right braces: scripts/words/error-words.test.ts.
import type { AppLanguage, Failure } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { fillFailureText } from "./failure-text.ts";

const MB = 1024 * 1024;

/** Fills one text in both languages. */
function fill(text: string, failure: Failure): Readonly<Record<AppLanguage, string>> {
  return {
    en: fillFailureText(text, failure, "en"),
    bg: fillFailureText(text, failure, "bg"),
  };
}

describe("fillFailureText", () => {
  it("leaves the text of a failure without values as it is", () => {
    expect(fill("No {space}.", { code: "STORAGE_FULL" }).en).toBe("No {space}.");
  });

  it("writes the name of a format wherever it is asked for", () => {
    const failure: Failure = { code: "FORMAT_NOT_TAKEN", values: { format: "DjVu" } };
    expect(fill("{format}? No {format}.", failure).en).toBe("DjVu? No DjVu.");
  });

  it.each([
    [300 * MB, "300 MB", "300 MB"],
    [12.64 * MB, "12.6 MB", "12,6 MB"],
    [1.25 * 1024 * MB, "1.3 GB", "1,3 GB"],
    [2500 * 1024 * MB, "2,500 GB", "2500 GB"],
    [70 * 1024, "70 kB", "70 kB"],
    [MB - 1, "1 MB", "1 MB"],
    [1024 * MB - 1, "1 GB", "1 GB"],
    [3, "0.1 kB", "0,1 kB"],
    [0, "0 kB", "0 kB"],
  ])("writes %d bytes as %s, and in Bulgarian as %s", (needed, en, bg) => {
    const failure: Failure = { code: "NO_SPACE_FOR_BOOK", values: { needed, used: 0 } };
    // A space that keeps number and unit on one line is as good as another one.
    const { en: english, bg: bulgarian } = fill("{needed}", failure);
    expect([english, bulgarian].map((text) => text.replaceAll(/\s/g, " "))).toEqual([en, bg]);
  });

  it.each([
    [["alice.epub"], "“alice.epub”", "„alice.epub“"],
    [["a.epub", "b.epub"], "“a.epub” and “b.epub”", "„a.epub“ и „b.epub“"],
    [["a", "", "c"], "“a”, “…”, and “c”", "„a“, „…“ и „c“"],
    [["{names} $& $1"], "“{names} $& $1”", "„{names} $& $1“"],
  ])("lists the names %j", (names, en, bg) => {
    const failure: Failure = { code: "BOOKS_NOT_ARRIVED", values: { names } };
    expect(fill("{names}", failure)).toEqual({ en, bg });
  });
});
