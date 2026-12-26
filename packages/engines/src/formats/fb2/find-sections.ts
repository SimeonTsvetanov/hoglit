// Finds the bodies and sections of a book by their tags, without making a tree of the whole text: a book of a million words would
// take a hundred megabytes as one.

/** A part of the text: from its first byte to the one behind its last. */
export interface Span {
  readonly from: number;
  readonly to: number;
}

/** A body of the book, or a section in it. */
export interface Section extends Span {
  /** How many sections of the book begin before it. A body has the number of the first one that it could hold. */
  readonly number: number;
  /** 0 for a body, 1 for a section in it. */
  readonly depth: number;
  /** Everything behind the name in its tag. */
  readonly attributes: string;
  /** Where its content begins, behind its tag. */
  readonly start: number;
  /** What stands in its title. Missing when it does not begin with one. */
  readonly title: Span | undefined;
  readonly sections: readonly Section[];
}

/** A section whose end was not seen yet. */
interface OpenSection extends Section {
  to: number;
  title: Span | undefined;
  readonly sections: OpenSection[];
}

/** A comment, a text that is no markup, or one of the tags that say how the book is divided. */
const PART = /<!--|<!\[CDATA\[|<(\/?)(?:[\w-]{1,40}:)?(body|section|title)(\s[^>]{0,2000})?>/g;
/** Where a title ends whose end was not seen yet. */
const NOT_ENDED = -1;
/** So far behind the tag of a section its title may begin. */
const TITLE_WITHIN = 200;

/**
 * Finds the bodies.
 *
 * @param characters - The text, each byte as one character.
 */
export function findBodies(characters: string): readonly Section[] {
  const bodies: OpenSection[] = [];
  const open: OpenSection[] = [];
  let number = 0;
  /** Ends the innermost section, or everything with the end of a body. */
  const close = (count: number, to: number): void => {
    for (const section of open.splice(open.length - count)) {
      section.to = to;
      if (section.title?.to === NOT_ENDED) section.title = undefined;
    }
  };
  const parts = new RegExp(PART);
  for (let found = parts.exec(characters); found !== null; found = parts.exec(characters)) {
    const [written, slash, name, attributes = ""] = found;
    const start = parts.lastIndex;
    if (name === undefined) {
      const end = characters.indexOf(written === "<!--" ? "-->" : "]]>", start);
      if (end === -1) break;
      parts.lastIndex = end;
    } else if (name === "title") {
      const top = open.at(-1);
      if (slash === "/" && top?.title?.to === NOT_ENDED) {
        top.title = { ...top.title, to: found.index };
      }
      if (slash === "" && top !== undefined && mayBeTitle(top, found.index, characters)) {
        top.title = { from: start, to: NOT_ENDED };
      }
    } else if (slash === "/") {
      if (name === "body") close(open.length, start);
      else if (open.length > 1) close(1, start);
    } else if (!attributes.endsWith("/") && (name === "section") === open.length > 0) {
      const at = { from: found.index, to: characters.length, start };
      const section = {
        ...at,
        number,
        depth: open.length,
        attributes,
        title: undefined,
        sections: [],
      };
      if (name === "section") number += 1;
      (open.at(-1)?.sections ?? bodies).push(section);
      open.push(section);
    }
  }
  close(open.length, characters.length); // because a file can end before its book does
  return bodies;
}

/** A title is the first thing in its section. That of a poem, or of the first section in it, is another one. */
function mayBeTitle(section: OpenSection, at: number, characters: string): boolean {
  return (
    section.title === undefined &&
    at - section.start < TITLE_WITHIN &&
    characters.slice(section.start, at).trim() === ""
  );
}
