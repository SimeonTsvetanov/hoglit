// That every code has its words in every language is checked in scripts/words/error-words.test.ts.
import { errorWordKeys } from "@app/core/contracts";
import { describe, expect, it } from "vitest";

describe("errorWordKeys", () => {
  it("returns the key of the sentence and the key of the next step", () => {
    expect(errorWordKeys("STORAGE_FULL")).toEqual({
      sentence: "error.STORAGE_FULL.sentence",
      nextStep: "error.STORAGE_FULL.nextStep",
    });
  });

  it("refuses a code that nobody declared", () => {
    // @ts-expect-error -- a misspelt code
    errorWordKeys("STORAGE_FUL");
  });
});
