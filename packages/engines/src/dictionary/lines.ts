// The text of a meaning as plain lines. A dictionary comes from anywhere, and many write HTML: nothing of it is ever put into the
// page. What is left are lines, and which words in them are strong or quiet.

/** Some words that are written alike. */
export interface LinePart {
  readonly text: string;
  /** `"strong"`: a heading or the word itself. `"quiet"`: an example, a sound, a remark. */
  readonly tone: "plain" | "strong" | "quiet";
}

/** One line. It has at least one part. */
export type Line = readonly LinePart[];

/** A longer text helps nobody on a phone. */
const MOST_LINES = 400;

const STRONG = new Set(["b", "strong", "k", "h1", "h2", "h3", "h4", "h5", "h6", "dt", "hw"]);
const QUIET = new Set(
  "i em small ex exm ex_orig ex_transl tr gr pos abr abbr co c dtrn_co sup sub".split(" "),
);
/** Each begins a line, and ends it. */
const OWN_LINE = new Set(
  "p div br hr li ol ul dl dt dd tr table blockquote h1 h2 h3 h4 h5 h6 def ex ar k".split(" "),
);
const UNSEEN = new Set(["script", "style", "head", "title", "template", "iframe", "object"]);

const NAMED_SIGNS: Readonly<Partial<Record<string, string>>> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  hellip: "…",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  middot: "·",
  bull: "•",
  times: "×",
  deg: "°",
};

/** Writes the signs that a markup names, such as `&lt;` and `&#1072;`. An unknown name stays as it is. */
function readSigns(text: string): string {
  return text.replace(/&(#x?[\da-f]+|[a-z]+);/gi, (whole, name: string) => {
    if (!name.startsWith("#")) return NAMED_SIGNS[name.toLowerCase()] ?? whole;
    const code = /^#x/i.test(name) ? Number.parseInt(name.slice(2), 16) : Number(name.slice(1));
    return Number.isInteger(code) && code > 31 && code <= 0x10_ff_ff
      ? String.fromCodePoint(code)
      : "";
  });
}

/** Gathers words into lines. */
class LineWriter {
  readonly #lines: Line[] = [];
  #parts: LinePart[] = [];

  add(text: string, tone: LinePart["tone"]): void {
    const last = this.#parts.at(-1);
    const isAtStart = last === undefined;
    const clean = (isAtStart ? text.trimStart() : text).replace(/[^\S\n]+/g, " ");
    if (clean === "") return;
    if (last?.tone === tone) this.#parts.splice(-1, 1, { text: last.text + clean, tone });
    else this.#parts.push({ text: clean, tone });
  }

  end(): void {
    if (this.#parts.some(({ text }) => text.trim() !== "")) this.#lines.push(this.#parts);
    this.#parts = [];
  }

  take(): readonly Line[] {
    this.end();
    return this.#lines.slice(0, MOST_LINES);
  }
}

/** Reads a text without any markup. */
export function readPlainLines(text: string): readonly Line[] {
  const writer = new LineWriter();
  for (const line of text.split("\n")) {
    writer.add(line, "plain");
    writer.end();
  }
  return writer.take();
}

const PIECES = /<!--[\s\S]*?-->|<(\/?)([a-z][\w-]*)[^>]*>|[^<]+|</gi;

/** What is open at a place of a marked text. */
class OpenTags {
  readonly #open: string[] = [];
  /** The numbers of the lists that are open, innermost last. A list without numbers has none. */
  readonly #lists: (number | undefined)[] = [];

  change(name: string, isEnd: boolean): void {
    if (name === "ol" || name === "ul") {
      if (isEnd) this.#lists.pop();
      else this.#lists.push(name === "ol" ? 0 : undefined);
    }
    if (isEnd) {
      const at = this.#open.lastIndexOf(name);
      if (at !== -1) this.#open.length = at; // what was left open inside is closed with it
    } else if (STRONG.has(name) || QUIET.has(name) || UNSEEN.has(name)) this.#open.push(name);
  }

  /** What stands before a point of the innermost list. */
  nextSign(): string {
    const number = this.#lists.at(-1);
    if (number === undefined) return this.#lists.length > 0 ? "• " : "";
    this.#lists.splice(-1, 1, number + 1);
    return `${String(number + 1)}. `;
  }

  get isUnseen(): boolean {
    return this.#open.some((name) => UNSEEN.has(name));
  }

  get tone(): LinePart["tone"] {
    const inner = this.#open.findLast((name) => STRONG.has(name) || QUIET.has(name));
    if (inner === undefined) return "plain";
    return STRONG.has(inner) ? "strong" : "quiet";
  }
}

/**
 * Reads a text with markup: HTML, XDXF and the markup of Pango.
 *
 * @param keepsLines - Whether a new line in the text is one for the reader too, as in XDXF. In HTML it is only a gap.
 */
export function readMarkedLines(text: string, keepsLines: boolean): readonly Line[] {
  const writer = new LineWriter();
  const tags = new OpenTags();
  for (const [piece, end, tag] of text.matchAll(PIECES)) {
    if (tag !== undefined) {
      const name = tag.toLowerCase();
      if (OWN_LINE.has(name)) writer.end();
      tags.change(name, end === "/");
      if (name === "li" && end === "") writer.add(tags.nextSign(), "plain");
    } else if (!piece.startsWith("<!--") && !tags.isUnseen) {
      addText(writer, keepsLines ? piece.split("\n") : [piece.replaceAll("\n", " ")], tags.tone);
    }
  }
  return writer.take();
}

/** Adds a text that goes on in the line of now, and has new lines of its own. */
function addText(writer: LineWriter, lines: readonly string[], tone: LinePart["tone"]): void {
  for (const [i, line] of lines.entries()) {
    if (i > 0) writer.end();
    writer.add(readSigns(line), tone);
  }
}
