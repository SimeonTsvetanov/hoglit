// What stands on the page now, by our own eyes: asked from the browser word by word, and not from the engine that is tested.

/** A word of a chapter with its box in the window. */
interface PlacedWord {
  readonly text: string;
  /** Where it begins: a word such as "to—to" can go on in the next line, or on the next page. */
  readonly box: DOMRect | undefined;
}

/** Returns the words that can be read on the page now, in the order of the text. */
export function listShownWords(frame: Document): readonly string[] {
  const element = frame.defaultView?.frameElement;
  // The engine moves the frame, which is as wide as all pages, under an opening as wide as one: two boxes further out.
  const opening = element?.parentElement?.parentElement?.getBoundingClientRect();
  if (element == null || opening === undefined) return []; // the frame is gone
  const around = element.getBoundingClientRect();
  return listWords(frame)
    .filter(({ box }) => {
      if (box === undefined) return false;
      const [x, y] = [
        around.left + box.left + box.width / 2,
        around.top + box.top + box.height / 2,
      ];
      const { left, right, top, bottom } = opening;
      return x >= left && x < right && y >= top && y < bottom;
    })
    .map(({ text }) => text);
}

/** Returns every word of a chapter as the book has it, cut at the same places. */
export function listAllWords(html: string): readonly string[] {
  return listTexts(new DOMParser().parseFromString(html, "text/html")).flatMap(
    ({ data }) => data.match(/\S+/g) ?? [],
  );
}

function listWords(page: Document): readonly PlacedWord[] {
  const range = page.createRange();
  return listTexts(page).flatMap((node) =>
    [...node.data.matchAll(/\S+/g)].map(({ index, 0: text }) => {
      range.setStart(node, index);
      range.setEnd(node, index + text.length);
      return { text, box: [...range.getClientRects()].find(({ width }) => width > 0) };
    }),
  );
}

function listTexts(page: Document): readonly Text[] {
  const walker = page.createTreeWalker(page.body, NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];
  while (walker.nextNode() !== null) texts.push(walker.currentNode as Text); // because it shows nothing else
  return texts;
}
