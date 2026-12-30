// Runs in Node: what a reader sees of a book that is one long roll. The frames of a roll stand in closed roots, where
// only the browser itself finds them.
import type { Page } from "@playwright/test";

/** One frame of the roll, and what of its text the window shows. */
interface SeenFrame {
  readonly top: number;
  readonly words: readonly string[];
}

/** Returns the words that the window shows, line by line from its top. */
export async function wordsInWindow(page: Page): Promise<readonly string[]> {
  const height = page.viewportSize()?.height ?? 0;
  const seen = await Promise.all(
    page
      .frames()
      .slice(1)
      .map(async (frame): Promise<SeenFrame> => {
        const box = await (await frame.frameElement()).boundingBox();
        const isSeen = box !== null && box.y < height && box.y + box.height > 0;
        if (!isSeen) return { top: 0, words: [] };
        const stretch = { from: -box.y, to: height - box.y };
        return { top: box.y, words: await frame.evaluate(listWordsBetween, stretch) };
      }),
  );
  return seen.toSorted((one, other) => one.top - other.top).flatMap(({ words }) => words);
}

/** Runs in a frame: lists the words whose middle lies between two heights. */
function listWordsBetween({ from, to }: { from: number; to: number }): string[] {
  const found: string[] = [];
  const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = texts.nextNode(); node !== null; node = texts.nextNode()) {
    for (const word of (node.nodeValue ?? "").matchAll(/\S+/g)) {
      range.setStart(node, word.index);
      range.setEnd(node, word.index + word[0].length);
      const { top, bottom, width } = range.getBoundingClientRect();
      const middle = (top + bottom) / 2;
      if (width > 0 && middle > from && middle < to) found.push(word[0]);
    }
  }
  return found;
}

/** Returns the middle of an element of the book in the window. */
export async function middleOnRoll(
  page: Page,
  selector: string,
): Promise<{ readonly x: number; readonly y: number }> {
  for (const frame of page.frames().slice(1)) {
    const around = await (await frame.frameElement()).boundingBox();
    const box = await frame.evaluate((wanted) => {
      const found = document.querySelector(wanted)?.getBoundingClientRect();
      return found && { x: found.x + found.width / 2, y: found.y + found.height / 2 };
    }, selector);
    if (box && around) return { x: around.x + box.x, y: around.y + box.y };
  }
  throw new Error(`No piece of the roll has ${selector}.`);
}
