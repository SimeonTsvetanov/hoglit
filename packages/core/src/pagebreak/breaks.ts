// Where a page has to begin although the browser would not begin one there. The browser lays the text out in columns, one
// for each page, and this module only answers with an offset: the engine sets a break before it, and the browser does the
// rest. So nothing here can lose or double a letter.
//
// There are two moments, and one function for each. Before the text is laid out one sentence may have to stand first on
// its page. After it a rule, such as "end with a sentence", may shorten a page that the browser has filled. Without a wish
// and without a rule there is no break: the pages are plain fill.
//
// An offset counts in the text of the chapter. With or without soft hyphens does not matter here, as long as the caller
// counts all of them in the same way.

/** What will be laid out in one go: a chapter, or a piece of a chapter that is too long for one layout. */
export interface TextToLayOut {
  /** The offset of the first character that is seen, counted from the start of the chapter, also in a later piece of it. */
  readonly start: number;
  /** The offset behind the last character that is seen. */
  readonly end: number;
}

/** One row of a page that is never divided: a line of text, or a picture. */
export interface PageRow {
  /** The offset of its first character. For a picture: that of the text behind it, so it counts as moving on with that text. */
  readonly start: number;
  /** How far down the page it reaches, from the top of the page, in the unit of {@link FullPage.height}. */
  readonly bottom: number;
}

/**
 * A page as the browser has filled it, one column. It ended because the next row did not fit: a page that ends with the
 * text, or before a break of ours, is short already and none of these.
 */
export interface FullPage {
  readonly rows: readonly PageRow[];
  /** How much a page can hold, in any unit. */
  readonly height: number;
  /** The offset at which the next page begins now. */
  readonly next: number;
}

/**
 * The interface for a rule about the end of a page. It answers with the offset at which the next page should begin, between
 * the start of this page and {@link FullPage.next}, or with `undefined` when the page may end as it does.
 *
 * @remarks
 * Whoever makes the rule gives it the text, so a rule may know sentences, headings or anything else. It need not ask
 * whether its answer can be followed: {@link breakByRule} does.
 */
export type PageEndRule = (page: FullPage) => number | undefined;

/** A page that is filled less than this is nearly empty: it looks as if the chapter were over. */
const LEAST_FILL = 1 / 3;

/**
 * Answers the wish "start here": where to set a break so that a page begins with exactly this character. Only the page
 * before it gets shorter. It needs no measuring, so the break can be set before the text is laid out for the first time.
 *
 * @param text - What will be laid out.
 * @param startHere - The offset of the character, or `undefined` without a wish.
 * @returns The offset for the break. `undefined` when there is no wish, or when nothing of this text would stand before the
 * break or behind it: that would make an empty page.
 */
export function breakToStartHere(
  text: TextToLayOut,
  startHere: number | undefined,
): number | undefined {
  if (startHere === undefined) return undefined;
  return startHere > text.start && startHere < text.end ? startHere : undefined;
}

/**
 * Asks a rule where a full page should end, and follows it unless the page would then be less than a third full.
 *
 * @remarks
 * For one page at a time, from the first on. A break inside a line makes the browser wrap the rest of the paragraph anew, so
 * what was measured behind the break is no longer true: set it, lay out, and measure the next page.
 *
 * It judges only this page. The lines that move on can leave a later one nearly empty: the last page, the one before
 * "start here", or one before a tall picture. Only the new layout shows that, so the engine has to look for it and take
 * the break back.
 *
 * @param page - Only a page that ended because it was full.
 * @param rule - The rule to ask.
 * @returns The offset for the break. `undefined` when the page stays as the browser has filled it.
 */
export function breakByRule(page: FullPage, rule: PageEndRule): number | undefined {
  const breakAt = rule(page);
  if (breakAt === undefined || breakAt >= page.next) return undefined;
  // The row in which the break falls counts too: its beginning stays.
  const bottoms = page.rows.filter(({ start }) => start < breakAt).map(({ bottom }) => bottom);
  // When no row stays, `Math.max()` is -Infinity: less than a third of any height, also of the 0 of a frame that is not
  // shown. So no page gets empty.
  return Math.max(...bottoms) < page.height * LEAST_FILL ? undefined : breakAt;
}
