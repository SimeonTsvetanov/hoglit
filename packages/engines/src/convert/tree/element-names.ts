// Which elements a book may hold, and what each may stand in. A browser bears a list inside a paragraph; a checker of EPUB
// files calls the whole book broken for it, and some e-ink readers stop there.

const words = (text: string): ReadonlySet<string> => new Set(text.split(" "));

/** Elements that make a block of their own. */
export const BLOCKS = words(
  "address article aside blockquote dd div dl dt figcaption figure footer h1 h2 h3 h4 h5 h6 header hr li nav ol p " +
    "pre section table tbody td tfoot th thead tr ul",
);

/** Elements that hold text and small elements, and no block. */
export const HOLDS_NO_BLOCK = words(
  "p pre h1 h2 h3 h4 h5 h6 dt abbr b bdi bdo cite code dfn em i kbd mark q rt ruby s samp small span strong sub sup time u var",
);

/** Every other element that a chapter may hold. */
const FURTHER = words(
  "a abbr b bdi bdo br caption cite code col colgroup del dfn em i img ins kbd mark math q rb rt rtc ruby s samp small " +
    "span strong sub sup svg time u var wbr",
);

/** Old elements, and what is written for each. */
const TODAY: ReadonlyMap<string, string> = new Map([
  ["acronym", "abbr"],
  ["big", "span"],
  ["center", "div"],
  ["dir", "ul"],
  ["font", "span"],
  ["hgroup", "div"],
  ["main", "div"],
  ["menu", "ul"],
  ["strike", "s"],
  ["tt", "code"],
]);

/** What an old element did to its text, now that another one stands for it. */
export const OLD_LOOKS: ReadonlyMap<string, string> = new Map([
  ["big", "font-size:larger"],
  ["center", "text-align:center"],
]);

/** What an element looks like by itself. A plain box that has to stand for it gets that look. */
export const OWN_LOOKS: ReadonlyMap<string, string> = new Map([
  ["b", "font-weight:bold"],
  ["cite", "font-style:italic"],
  ["code", "font-family:monospace"],
  ["dfn", "font-style:italic"],
  ["em", "font-style:italic"],
  ["i", "font-style:italic"],
  ["s", "text-decoration:line-through"],
  ["small", "font-size:smaller"],
  ["strong", "font-weight:bold"],
  ["u", "text-decoration:underline"],
]);

/** Elements that hold nothing. */
export const EMPTY = words("br col hr img wbr");

/** What a list and a table may hold directly, and what stands around anything else in them. */
export const PARTS_OF: ReadonlyMap<
  string,
  { readonly may: ReadonlySet<string>; readonly else: string }
> = new Map([
  ["ul", { may: words("li"), else: "li" }],
  ["ol", { may: words("li"), else: "li" }],
  ["dl", { may: words("dt dd"), else: "dd" }],
]);

/** Elements that mean something only directly in these. Elsewhere each is a plain box. */
export const ONLY_IN: ReadonlyMap<string, ReadonlySet<string>> = new Map([
  ["li", words("ul ol")],
  ["dt", words("dl")],
  ["dd", words("dl")],
  ["figcaption", words("figure")],
]);

/** Returns the name under which an element is written: its own, that of today, or a plain one for what no book may hold. */
export function nameToday(name: string): string {
  const own = TODAY.get(name) ?? name;
  return BLOCKS.has(own) || FURTHER.has(own) ? own : "span";
}
