import type { ChapterText, Result } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { createTextInWait } from "./text-in-wait.ts";

const TEXT: Result<ChapterText> = { ok: true, value: { text: "Sea", lines: [0], language: "en" } };

/** Tells whether a promise has come to an end after everything that was waiting. */
async function hasEnded(promise: Promise<unknown>): Promise<boolean> {
  const later = new Promise((resolve) => setTimeout(resolve, 5, false));
  const ended = promise.then(
    () => true,
    () => true,
  );
  return Promise.race([ended, later]) as Promise<boolean>; // because `race` forgets the types
}

describe("the text of an open book", () => {
  it("is read while the book is open, and a mistake is heard", async () => {
    const text = createTextInWait();
    text.begin({ readText: () => Promise.resolve(TEXT) });
    expect(await text.readText(0)).toBe(TEXT);
    text.begin({ readText: () => Promise.reject(new Error("no such chapter")) });
    await expect(text.readText(9)).rejects.toThrow("no such chapter");
  });

  it("gives no answer before the book is open and after it has closed", async () => {
    const text = createTextInWait();
    expect(await hasEnded(text.readText(0))).toBe(false);
    for (const answer of [
      Promise.withResolvers<typeof TEXT>(),
      Promise.withResolvers<typeof TEXT>(),
    ]) {
      text.begin({ readText: () => answer.promise });
      const asked = text.readText(0);
      text.end();
      answer.reject(new Error("the file is gone"));
      expect(await hasEnded(asked)).toBe(false);
    }
  });
});
