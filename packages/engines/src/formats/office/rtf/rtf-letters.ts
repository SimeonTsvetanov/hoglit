// The letters of an RTF. It comes from a time without Unicode: a letter is a number, and the font says of which alphabet.

/** The encodings by the number that Windows gives to them. */
const PAGES: ReadonlyMap<number, string> = new Map([
  ...[1250, 1251, 1252, 1253, 1254, 1255, 1256, 1257, 1258, 874].map(
    (page) => [page, `windows-${String(page)}`] as const,
  ),
  [866, "ibm866"],
  [932, "shift_jis"],
  [936, "gbk"],
  [949, "euc-kr"],
  [950, "big5"],
  [10_000, "macintosh"],
  [10_007, "x-mac-cyrillic"],
  [65_001, "utf-8"],
]);

/** The number of an encoding by that of an alphabet, `\fcharset204` for the Cyrillic one. */
const PAGE_OF_ALPHABET: ReadonlyMap<number, number> = new Map([
  [77, 10_000],
  [128, 932],
  [129, 949],
  [134, 936],
  [136, 950],
  [161, 1253],
  [162, 1254],
  [163, 1258],
  [177, 1255],
  [178, 1256],
  [186, 1257],
  [204, 1251],
  [222, 874],
  [238, 1250],
]);

/** The number that stands for a font of signs. Only that font knows what they show, and most of them are the dots of lists. */
export const SIGNS = -1;
/** The usual encoding of Windows. */
export const USUAL_PAGE = 1252;

/** Returns the encoding of an alphabet, or `undefined` when it is that of the document. */
export function pageOf(alphabet: number): number | undefined {
  return alphabet === 2 ? SIGNS : PAGE_OF_ALPHABET.get(alphabet);
}

const decoders = new Map<number, TextDecoder>();

/** Reads letters in an encoding. */
export function decodePage(bytes: Uint8Array, page: number): string {
  if (page === SIGNS) return "\u2022".repeat(bytes.length);
  const known = decoders.get(page) ?? new TextDecoder(PAGES.get(page) ?? "windows-1252");
  decoders.set(page, known);
  return known.decode(bytes);
}

/** The words that stand for one letter. */
export const LETTER_WORDS: ReadonlyMap<string, string> = new Map([
  ["~", "\u00a0"],
  ["-", "\u00ad"],
  ["_", "\u2011"],
  ["\\", "\\"],
  ["{", "{"],
  ["}", "}"],
  ["tab", "\u2003"],
  ["emdash", "\u2014"],
  ["endash", "\u2013"],
  ["emspace", "\u2003"],
  ["enspace", "\u2002"],
  ["qmspace", "\u2005"],
  ["bullet", "\u2022"],
  ["lquote", "\u2018"],
  ["rquote", "\u2019"],
  ["ldblquote", "\u201c"],
  ["rdblquote", "\u201d"],
  ["zwj", "\u200d"],
  ["zwnj", "\u200c"],
]);
