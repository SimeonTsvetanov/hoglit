// What stands on the page now, by our own eyes: asked from the browser word by word, and not from the engine that is tested.

/** A word of a chapter with its box in the window. */
interface PlacedWord {
  readonly text: string;
  /** Where it begins: a word such as "to—to" can go on in the next line, or on the next page. */
  readonly box: DOMRect | undefined;
}

/** Returns the words that can be read on the page now, in the order of the text. */
export const listShownWords = (frame: Document): readonly string[] =>
  listShown(frame).map(({ text }) => text);

/**
 * Returns where in the window each word stands that can be read now, as "left,top": to compare before and after something came
 * over the page.
 */
export const listShownPlaces = (frame: Document): readonly string[] =>
  // Not from the half: while a page slides in, the browser says 148.49999 for 148.5.
  listShown(frame).map(({ place }) => place.map((length) => Math.round(length - 0.01)).join());

/** Lists the words on the page now, each with its left upper corner in the window. */
function listShown(
  frame: Document,
): readonly { readonly text: string; readonly place: readonly number[] }[] {
  const element = frame.defaultView?.frameElement;
  // The engine moves the frame, which is as wide as all pages, under an opening as wide as one: two boxes further out.
  const opening = element?.parentElement?.parentElement?.getBoundingClientRect();
  if (element?.parentElement == null || opening === undefined) return []; // the frame is gone
  // A page that has just turned still slides in. It has turned already: what is asked is where it comes to stand.
  const slide = new DOMMatrix(getComputedStyle(element.parentElement).transform);
  const { left: x0, top: y0 } = element.getBoundingClientRect();
  const around = { left: x0 - slide.m41, top: y0 - slide.m42 };
  return listWords(frame).flatMap(({ text, box }) => {
    if (box === undefined) return [];
    const [x, y] = [around.left + box.left + box.width / 2, around.top + box.top + box.height / 2];
    const { left, right, top, bottom } = opening;
    const isShown = x >= left && x < right && y >= top && y < bottom;
    return isShown ? [{ text, place: [around.left + box.left, around.top + box.top] }] : [];
  });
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
