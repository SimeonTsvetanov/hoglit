import type { PageDress } from "@app/core/contracts";
import { PLAIN_DRESS } from "@app/core/contracts/kit";
import { describe, expect, it } from "vitest";
import { roomFor } from "./page-margins.ts";

/** Where the texts stand, from the left edge, as the copied engine calculates it (`#top` and `#beforeRender` in paginator.js). */
function textsIn(width: number, dress: Partial<PageDress>): readonly string[] {
  const { count } = { ...PLAIN_DRESS, ...dress }.columns;
  const { gap, page } = roomFor(width, { ...PLAIN_DRESS, ...dress });
  const pages = Math.min(width, page * count);
  const share = gap / 100;
  const free = (share / (1 - share)) * pages;
  const text = pages / count - free;
  return Array.from({ length: count }, (_, index) => {
    const start = (width - pages) / 2 + free / 2 + index * (text + free);
    return `${start.toFixed(0)}+${text.toFixed(0)}`;
  });
}

describe("roomFor", () => {
  it.each([
    [320, 24, "24+272"],
    [390, 44, "44+302"],
    [640, 24, "24+592"],
    [800, 44, "124+552"],
    [1_700, 12, "542+616"],
  ])("in %i px leaves margins of %i px on both sides of one text", (width, margins, text) => {
    expect(textsIn(width, { margins, columns: { count: 1, gap: 0 } })).toEqual([text]);
  });

  it.each([
    [390, 1],
    [640, 2],
    [840, 2],
  ] as const)(
    "lets the engine hear of a window of %i px with %i pages that grows",
    (width, count) => {
      const { page } = roomFor(width, { ...PLAIN_DRESS, columns: { count, gap: 0 } });
      expect(page * count).toBeGreaterThan(width);
      expect(Math.min(count, Math.ceil(width / page))).toBe(count); // so many it makes
    },
  );

  it.each([
    ["two pages without a hinge", 1_000, 0, ["24+452", "524+452"]],
    ["a hinge of 20 at 410", 840, 20, ["34+352", "454+352"]],
    ["a wide window: both close to the middle", 1_600, 0, ["184+592", "824+592"]],
  ] as const)("%s", (_, width, gap, texts) => {
    expect(textsIn(width, { margins: 24, columns: { count: 2, gap } })).toEqual(texts);
  });
});
