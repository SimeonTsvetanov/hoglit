// A chapter as a plain list of blocks. A text file, a Word file and an FB2 know no elements in elements, only one paragraph after another.

/** What a piece of text looks like. */
export interface Look {
  readonly isBold: boolean;
  readonly isItalic: boolean;
  readonly isUnderlined: boolean;
  readonly isStruck: boolean;
  readonly isCode: boolean;
  /** A little higher or lower than the line, as the sign of a footnote is. */
  readonly shift: "up" | "down" | undefined;
  /** The name of the link that it is, for `BookContent.goalOf`. */
  readonly link: string | undefined;
}

/** A piece of text with one look. A line that has to end inside of a paragraph ends with "\n". */
export interface Run {
  readonly kind: "run";
  readonly text: string;
  readonly look: Look;
}

/** A picture that stands in a paragraph or alone in one. */
export interface PictureRun {
  readonly kind: "picture";
  /** For the shelf of pictures. */
  readonly name: string;
  readonly alt: string;
}

/** Something in a line. */
export type Inline = Run | PictureRun;

/** What a paragraph is. */
export type Role =
  | { readonly name: "heading"; /** From 1 to 6. */ readonly level: number }
  | { readonly name: "paragraph" }
  | {
      readonly name: "item";
      /** How many lists it is in, from 1. */
      readonly depth: number;
      /** "•", or its number with a dot. Empty in the second paragraph of an item. */
      readonly mark: string;
    }
  | { readonly name: "code" };

/** A paragraph of any kind. */
export interface TextBlock {
  readonly kind: "text";
  readonly role: Role;
  readonly content: readonly Inline[];
  /** What links lead to: the ids of the elements that begin here. */
  readonly ids: readonly string[];
  /** Missing: as the reader has it. */
  readonly align: "left" | "center" | "right" | "justify" | undefined;
  readonly isQuote: boolean;
}

/** A table: rows of cells, each with one line. */
export interface TableBlock {
  readonly kind: "table";
  readonly rows: readonly {
    readonly isHead: boolean;
    readonly cells: readonly (readonly Inline[])[];
  }[];
  readonly ids: readonly string[];
}

/** A line across the page. */
export interface RuleBlock {
  readonly kind: "rule";
}

/** One block. */
export type Block = TextBlock | TableBlock | RuleBlock;

/** The look of a text to which nothing was done. */
export const PLAIN: Look = {
  isBold: false,
  isItalic: false,
  isUnderlined: false,
  isStruck: false,
  isCode: false,
  shift: undefined,
  link: undefined,
};

/** Returns the bare text of a line. */
export const plainText = (content: readonly Inline[]): string =>
  content.map((inline) => (inline.kind === "run" ? inline.text : "")).join("");
