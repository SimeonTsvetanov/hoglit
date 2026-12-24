// The check "contrast": every text of the page and every control stands out from what is behind it (WCAG 2.2 AA, 1.4.3
// and 1.4.11).
import { brightnessOf, contrastOf, mix, readColour } from "./colour.ts";
import {
  controlsOf,
  type Drawn,
  isField,
  isTurnedOff,
  linesOf,
  pagesOf,
  pointsIn,
} from "./drawn.ts";
import { bringIntoView, isInView, keepScroll } from "./holders.ts";
import {
  brightnessAt,
  type Picture,
  pixelsIn,
  readWindow,
  readWindowWithoutLetters,
} from "./picture.ts";

const TEXT_NEEDS = 4.5;
const LARGE_TEXT_NEEDS = 3;
const CONTROL_NEEDS = 3;

/** The same window twice: as a person sees it, and what is left behind the letters. */
interface Pictures {
  readonly asSeen: Picture;
  readonly withoutLetters: Picture;
}

/** Finds each text that is too pale, each control without a text that is hard to find, and a page of a book without any. */
export function findPale(screen: Element): Promise<readonly string[]> {
  const waiting = new Set([
    ...linesOf(screen).filter(({ element }) => !isTurnedOff(element)),
    ...controlsOf(screen).filter(({ element }) => linesOf(element).length === 0),
    ...pagesOf(screen),
  ]);
  return keepScroll(screen, async () => {
    await letGoodOnesPass(waiting);
    const faults: string[] = [];
    // Two pictures serve all that is in view with the first one that waits; the loop skips what was deleted.
    for (const first of waiting) {
      bringIntoView(first);
      const pictures = await takePictures();
      for (const one of [...waiting].filter((drawn) => drawn === first || isInView(drawn))) {
        const found = judge(one, pictures);
        // In a picture made for another one a fixed bar can lie over it. It is judged again in the middle.
        if (found.length > 0 && one !== first) continue;
        faults.push(...found);
        waiting.delete(one);
      }
    }
    return faults;
  });
}

/**
 * Takes away what stands out well, a window at a time, because on a long page nearly everything does. What does not is left
 * for a closer look: something fixed may lie over it at the place where it stands now.
 */
async function letGoodOnesPass(waiting: Set<Drawn>): Promise<void> {
  for (const first of waiting) {
    bringIntoView(first);
    // The window above the first one is done already. With the last one in the middle, the window below it is seen too.
    const last = [...waiting].findLast(isInView);
    if (last !== undefined) bringIntoView(last);
    const pictures = await takePictures();
    for (const one of [...waiting].filter(isInView)) {
      if (judge(one, pictures).length === 0) waiting.delete(one);
    }
  }
}

async function takePictures(): Promise<Pictures> {
  return { asSeen: await readWindow(), withoutLetters: await readWindowWithoutLetters() };
}

/** Judges the letters of a line or a field, the shape of a control that shows none, and a page of a book. */
function judge(drawn: Drawn, pictures: Pictures): readonly string[] {
  if (drawn.kind === "page") return judgePage(drawn, pictures);
  const letters = drawn.kind === "line" ? lettersOfLine(drawn) : lettersInField(drawn.element);
  return letters === undefined
    ? judgeShape(drawn, pictures)
    : judgeLetters(drawn, letters, pictures);
}

/** What is written somewhere: its style, and the box in which it stands. */
interface Letters {
  readonly style: CSSStyleDeclaration;
  readonly box: DOMRect;
}

function lettersOfLine({ element, box }: Drawn): Letters {
  return { style: getComputedStyle(element), box: box() };
}

/** Fields that draw a shape for their value, and no letters. */
const SHAPES = "[type='checkbox'], [type='radio'], [type='range'], [type='color'], [type='image']";

/** The letters in a field are no text of the page: its value or, while it is empty, its placeholder. */
function lettersInField(element: Element): Letters | undefined {
  if (!isField(element) || element.matches(SHAPES)) return undefined;
  const isEmpty = element.matches(":placeholder-shown");
  if (!isEmpty && element.value === "") return undefined;
  const style = getComputedStyle(element, isEmpty ? "::placeholder" : null);
  return { style, box: element.getBoundingClientRect() };
}

function judgeLetters(
  { element, name }: Drawn,
  { style, box }: Letters,
  pictures: Pictures,
): readonly string[] {
  const contrast =
    isField(element) || isFaded(element)
      ? readContrast(box, pictures)
      : calculateContrast(letterColourOf(element, style), box, pictures);
  const needed = isLarge(style) ? LARGE_TEXT_NEEDS : TEXT_NEEDS;
  if (contrast < needed) {
    return [
      `${name} has a contrast of ${shorten(contrast)} to what is behind it and needs ${String(needed)}. ` +
        `Take --look-ink or --look-soft, or put a panel under the text.`,
    ];
  }
  return isSeen(box, pictures)
    ? []
    : [
        `${name} cannot be seen: the window looks the same without it. ` +
          `Take away what hides it: something over it, its own ::after, or a mask.`,
      ];
}

/** The lowest contrast along the letters. Their colour is calculated: thin letters have hardly a pixel of it. */
function calculateContrast(
  letterColour: string,
  box: DOMRect,
  { withoutLetters }: Pictures,
): number {
  const { colour, alpha } = readColour(letterColour);
  const contrasts = pointsIn(box).flatMap(({ x, y }) => {
    const behind = withoutLetters.colourAt(x, y);
    if (behind === undefined) return [];
    return [contrastOf(brightnessOf(mix(colour, behind, alpha)), brightnessOf(behind))];
  });
  return Math.min(...contrasts);
}

/**
 * The contrast of the strongest pixel of the letters, for two places where nothing can be calculated. A half-transparent
 * box lets the page through its letters and through its own ground, and the picture shows the ground only after that. In
 * the box of a field the browser draws more than letters: an arrow, a cross, round corners with the page behind them.
 */
function readContrast(box: DOMRect, { asSeen, withoutLetters }: Pictures): number {
  return [...pixelsIn(box)].reduce((highest, pixel) => {
    const [seen, behind] = [brightnessAt(asSeen, pixel), brightnessAt(withoutLetters, pixel)];
    if (seen === undefined || behind === undefined) return highest;
    return Math.max(highest, contrastOf(seen, behind));
  }, 1);
}

function letterColourOf(
  element: Element,
  { fill, webkitTextFillColor }: CSSStyleDeclaration,
): string {
  return element instanceof SVGElement ? fill : webkitTextFillColor;
}

function isFaded(element: Element | null): boolean {
  return (
    element !== null &&
    (getComputedStyle(element).opacity !== "1" || isFaded(element.parentElement))
  );
}

/** WCAG calls a text large from 24 px on, and a bold one from 18.66 px (14 pt). */
function isLarge({ fontSize, fontWeight }: CSSStyleDeclaration): boolean {
  const size = Number.parseFloat(fontSize);
  return size >= 24 || (size >= 18.66 && Number(fontWeight) >= 700);
}

function isSeen(box: DOMRect, { asSeen, withoutLetters }: Pictures): boolean {
  for (const pixel of pixelsIn(box)) {
    if (brightnessAt(asSeen, pixel) !== brightnessAt(withoutLetters, pixel)) return true;
  }
  return false;
}

/** An icon, or a field without one, has no letters to measure: something in its box has to stand out from the rest. */
function judgeShape({ element, name, box }: Drawn, { asSeen }: Pictures): readonly string[] {
  // In the box of a round button the page shows at the corners. That contrast is not the one of the icon.
  const shape = element.querySelector("svg, img")?.getBoundingClientRect() ?? box();
  const contrast = findStrongest(shape, asSeen);
  // Not in the picture at all: that is for the check "cut" to say.
  if (contrast === undefined || contrast >= CONTROL_NEEDS) return [];
  return [
    `${name} has no text, and its shape has a contrast of ${shorten(contrast)} and needs ${String(CONTROL_NEEDS)}. ` +
      `Give the icon or the edge a stronger colour.`,
  ];
}

/**
 * The letters of a book cannot be found one by one from outside its frame. But where some stand, the darkest and the
 * brightest pixel are as far apart as a text needs.
 */
function judgePage({ name, box }: Drawn, { asSeen }: Pictures): readonly string[] {
  const contrast = findStrongest(box(), asSeen);
  if (contrast === undefined || contrast >= TEXT_NEEDS) return [];
  return [
    `${name} shows nothing that can be read: its strongest contrast is ${shorten(contrast)}. ` +
      `Look whether the book has opened, and whether its letters have the colour of the paper.`,
  ];
}

/** The contrast between the brightest and the darkest pixel of a box, or `undefined` outside the picture. */
function findStrongest(box: DOMRect, asSeen: Picture): number | undefined {
  const brightnesses = [...pixelsIn(box)].flatMap((pixel) => brightnessAt(asSeen, pixel) ?? []);
  if (brightnesses.length === 0) return undefined;
  const highest = brightnesses.reduce((one, other) => Math.max(one, other));
  const lowest = brightnesses.reduce((one, other) => Math.min(one, other));
  return contrastOf(highest, lowest);
}

/** Rounds down, so that 4.496 is not said to be 4.5. */
const shorten = (contrast: number): string => (Math.floor(contrast * 100) / 100).toFixed(2);
