// The address at which a few words are translated.
import { describe, expect, it } from "vitest";
import { MOST_TRANSLATED_LETTERS, translateAddress } from "./translate-address.ts";

const textOf = (address: string): string | null => new URL(address).searchParams.get("text");

describe("translateAddress", () => {
  it("leads to Google Translate, with the words and the language to read them in", () => {
    const address = new URL(translateAddress("  Морето беше тихо & синьо.  ", "en"));
    expect(address.origin + address.pathname).toBe("https://translate.google.com/");
    expect(Object.fromEntries(address.searchParams)).toEqual({
      sl: "auto",
      tl: "en",
      text: "Морето беше тихо & синьо.",
      op: "translate",
    });
  });

  it("cuts a long text at the end of a word", () => {
    const long = "таралеж ".repeat(400);
    const text = textOf(translateAddress(long, "en")) ?? "";
    expect(Array.from(text).length).toBeLessThanOrEqual(MOST_TRANSLATED_LETTERS);
    expect(text.endsWith("таралеж")).toBe(true);
  });

  it("cuts one endless word between two letters, and never inside one", () => {
    const text = textOf(translateAddress("🦔".repeat(2_000), "bg")) ?? "";
    expect(Array.from(text)).toHaveLength(MOST_TRANSLATED_LETTERS);
    expect(text.isWellFormed()).toBe(true);
  });
});
