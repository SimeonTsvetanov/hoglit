// Reads Markdown: a library makes HTML of it, and from there it is read like a page.
import { type WrittenText } from "@app/engines/books";
import { Marked } from "marked";
import { readPage } from "./read-page.ts";
import { PLAIN_STYLES } from "./plain-styles.ts";

/** What stands between two lines of "---" at the beginning: the title, the author and more, one in a line. */
const FRONT_MATTER = /^---\n([^]{0,20000}?)\n(?:---|\.\.\.)(?:\n|$)/;

/**
 * Marks that nobody writes in another text: a title with "#", a block between lines of "```", or a link. The text has to be told by what is in
 * it, because no engine is told the name of a file.
 */
const MARKS = /^#{1,6}[ \t]+\S|^```|\]\((?:https?:|#|[\w./-]+\.(?:md|html?|png|jpe?g|gif|webp)\))/m;

/** Says whether a text is written in Markdown. */
export function isMarkdown(text: string): boolean {
  return MARKS.test(text) || /^(?:title|author):/im.test(FRONT_MATTER.exec(text)?.[1] ?? "");
}

/** Reads a text in Markdown. */
export function readMarkdown(text: string): WrittenText {
  const front = FRONT_MATTER.exec(text);
  const said = (name: string): string =>
    new RegExp(`^${name}:[ \\t]*["']?(.*?)["']?[ \\t]*$`, "im").exec(front?.[1] ?? "")?.[1] ?? "";
  // One of our own, because the usual one is shared by everything that is loaded.
  const html = new Marked({ async: false, gfm: true }).parse(text.slice(front?.[0].length ?? 0), {
    async: false,
  });
  const page = readPage(html);
  const language = said("lang(?:uage)?");
  return {
    ...page,
    format: "md",
    styles: [PLAIN_STYLES],
    title: said("title") || page.title,
    authors: said("author") === "" ? page.authors : [said("author")],
    language: language === "" ? page.language : language,
  };
}
