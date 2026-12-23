import { APP_LANGUAGES } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { APP, type AppFacts } from "../../app.config.ts";
import { renderStoreTexts } from "./store-texts.ts";
import { fillTexts, type FilledTexts } from "./texts.ts";

/** The words that SPEC AC-79 asks for. */
const DRM_PROMISE = {
  en: "DRM-free files only",
  bg: "Само файлове без защита срещу копиране (DRM)",
};
const TEXTS = fillTexts("en", APP);
/** How many characters the full text has besides its description. */
const REST = lengthOf("full-description.txt", TEXTS) - TEXTS.description.length;

function render(texts: FilledTexts): ReadonlyMap<string, string> {
  return new Map(renderStoreTexts(APP, texts));
}

function lengthOf(file: string, texts: FilledTexts): number {
  return (render(texts).get(`store/en/${file}`) ?? "").trimEnd().length;
}

describe("the store texts", () => {
  it.each(APP_LANGUAGES)(
    "fit the store in %s, and say that only files without DRM open",
    (language) => {
      const files = render(fillTexts(language, APP));
      expect([...files.keys()]).toEqual([
        `store/${language}/title.txt`,
        `store/${language}/short-description.txt`,
        `store/${language}/full-description.txt`,
      ]);
      expect(files.get(`store/${language}/full-description.txt`)).toContain(DRM_PROMISE[language]);
    },
  );

  it("name the address for help only while it is one of ours", () => {
    const fullText = (facts: AppFacts): string | undefined =>
      new Map(renderStoreTexts(facts, TEXTS)).get("store/en/full-description.txt");
    expect(fullText({ ...APP, mailboxes: ["support"] })).toContain(`support@${APP.domain}`);
    expect(fullText({ ...APP, mailboxes: ["hello"] })).not.toContain("support@");
  });

  it.each([
    { file: "title.txt", limit: 30, make: (size: number) => ({ title: "x".repeat(size) }) },
    {
      file: "short-description.txt",
      limit: 80,
      make: (size: number) => ({ description: "x".repeat(size) }),
    },
    {
      file: "full-description.txt",
      limit: 4000,
      // The description is short, so the length is made up in the note about Pro.
      make: (size: number) => ({
        description: "",
        plans: { ...TEXTS.plans, note: "x".repeat(size - REST + TEXTS.plans.note.length) },
      }),
    },
  ])("takes $limit characters in $file and refuses one more", ({ file, limit, make }) => {
    expect(lengthOf(file, { ...TEXTS, ...make(limit) })).toBeLessThanOrEqual(limit);
    expect(() => render({ ...TEXTS, ...make(limit + 1) })).toThrow(
      `store/en/${file} would have ${String(limit + 1)} characters, and Google Play takes at most ${String(limit)}`,
    );
  });
});
