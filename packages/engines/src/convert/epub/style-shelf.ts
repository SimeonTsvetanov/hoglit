// The style sheets of the new book: those of the publisher, each once, and a few lines of ours behind them.

/** Behind all others: no picture is wider or higher than the page. */
const OURS = "img { max-width: 100%; max-height: 100%; }\n";
/** The smallest readers leave out a longer sheet as a whole, and would then have no style at all. */
const LONGEST_SHEET = 120_000;
/** What an EPUB may not say in a style. */
const FORBIDDEN = /(?:^|(?<=[;{]))\s*(?:direction|unicode-bidi)\s*:[^;}]*;?/gi;

/** The sheets of a book on their way into the new file. */
export interface StyleShelf {
  /** Returns the numbers of the sheets of a chapter, and gives each new one to `keep`. */
  readonly place: (
    styles: readonly string[],
    keep: (number: number, style: string) => Promise<void>,
  ) => Promise<readonly number[]>;
}

/** Creates an empty shelf. */
export function createStyleShelf(): StyleShelf {
  const known = new Map<string, number>();
  return {
    place: async (styles, keep) => {
      const numbers: number[] = [];
      for (const style of [...styles, OURS]) {
        const clean = style.replaceAll(FORBIDDEN, "").trim();
        if (clean === "" || clean.length > LONGEST_SHEET) continue;
        const number = known.get(clean) ?? known.size;
        if (!known.has(clean)) {
          known.set(clean, number);
          await keep(number, clean);
        }
        numbers.push(number);
      }
      return numbers;
    },
  };
}
