// The comics of these tests, and how a spec opens one.
import type { Page } from "@playwright/test";
import { makePage, packZip, type Rgb } from "@app/samples";
import { expect } from "../../support/test.ts";
import type { SeenPage } from "./page.ts";

const RED: Rgb = [200, 60, 60];
const BLUE: Rgb = [60, 110, 200];

type Opening = Omit<Parameters<Window["fixedPages"]["open"]>[0], "comic">;

/** What a comic is made of. */
interface ComicParts {
  readonly pageCount?: number;
  /** Of each page, in points. Without it 600 by 900. */
  readonly size?: { readonly width: number; readonly height: number };
  readonly isManga?: boolean;
  /** The number of a page, from 1, whose picture has only its first bytes: of one that is cut later, browsers show what there is. */
  readonly damaged?: number;
}

/** Makes one, as text in Base64. */
export function makeComic({ pageCount = 7, size, isManga, damaged }: ComicParts = {}): string {
  const picture = makePage({ width: 600, height: 900, ...size, colours: [RED, BLUE] });
  const files = new Map<string, Uint8Array<ArrayBuffer>>();
  for (let page = 1; page <= pageCount; page += 1) {
    files.set(`page ${String(page)}.png`, page === damaged ? picture.slice(0, 20) : picture);
  }
  if (isManga === true) {
    const note = "<ComicInfo><Manga>YesAndRightToLeft</Manga></ComicInfo>";
    files.set("ComicInfo.xml", new TextEncoder().encode(note));
  }
  return Buffer.from(packZip(files)).toString("base64");
}

/** Goes to the test page and opens a comic there. */
export async function openComic(page: Page, parts?: ComicParts, opening?: Opening): Promise<void> {
  await page.goto("/fixed/");
  const given = { ...opening, comic: makeComic(parts) };
  expect(await page.evaluate((one) => window.fixedPages.open(one), given)).toBeUndefined();
}

/** Returns the pages that are seen, from the left to the right. */
export const seenOn = (page: Page): Promise<readonly SeenPage[]> =>
  page.evaluate(() => window.fixedPages.seen());

/** Returns only their names, such as "2 / 7". */
export const namesOn = async (page: Page): Promise<readonly string[]> =>
  (await seenOn(page)).map(({ name }) => name);

/** Turns so often, and returns what each turn has answered. */
export const turnOn = (
  page: Page,
  way: "forward" | "back",
  times = 1,
): Promise<readonly string[]> =>
  page.evaluate(
    async ([to, count]) => {
      const answers: string[] = [];
      for (let turns = 0; turns < count; turns += 1) answers.push(await window.fixedPages.turn(to));
      return answers;
    },
    [way, times] as const,
  );
