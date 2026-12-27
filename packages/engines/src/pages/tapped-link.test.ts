import { describe, expect, it } from "vitest";
import { looksLikeNoteMark } from "./tapped-link.ts";

const plain = { names: " ", isRaised: false };

describe("looksLikeNoteMark", () => {
  it.each(["1", "[1]", " (12) ", "1.", "*", "†‡", "a", "[б]"])("takes %s for a mark", (text) => {
    expect(looksLikeNoteMark({ ...plain, text })).toBe(true);
  });

  it.each(["Chapter 1", "The notes of the book", "12345", "see", ""])(
    "takes %s on the line for a place",
    (text) => {
      expect(looksLikeNoteMark({ ...plain, text })).toBe(false);
    },
  );

  it("takes a few raised letters for a mark, and a raised line for a place", () => {
    expect(looksLikeNoteMark({ ...plain, text: "12a", isRaised: true })).toBe(true);
    expect(looksLikeNoteMark({ ...plain, text: "The next chapter", isRaised: true })).toBe(false);
  });

  it.each(["doc-noteref ", " noteref", " footnote-ref", " calibre3 note"])(
    "believes a book that calls it one: %s",
    (names) => {
      expect(looksLikeNoteMark({ names, text: "see the note", isRaised: false })).toBe(true);
    },
  );

  it("does not find the word in the middle of another", () => {
    expect(looksLikeNoteMark({ names: " keynotes", text: "Keynotes", isRaised: false })).toBe(
      false,
    );
  });
});
