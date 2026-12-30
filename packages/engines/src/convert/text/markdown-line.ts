// Writes one line of text with the signs of Markdown.
import type { Inline, Look } from "../blocks/block.ts";

/** Signs that would mean something there. */
const SIGNS = /[\\`*_[\]<>#]/g;

/** Writes a line. Pictures cannot go along in a single file, so that only their description stays. */
export function markdownLine(content: readonly Inline[]): string {
  return content
    .map((inline) =>
      inline.kind === "run" ? writeRun(inline.text, inline.look) : escapeSigns(inline.alt),
    )
    .join("");
}

const escapeSigns = (text: string): string => text.replaceAll(SIGNS, String.raw`\$&`);

function writeRun(text: string, look: Look): string {
  // A sign has to touch the word: "** word**" is not bold.
  const [, before = "", inside = "", after = ""] = /^(\s*)([\s\S]*?)(\s*)$/.exec(text) ?? [];
  if (inside === "") return text;
  if (look.isCode) return `${before}\`${inside.replaceAll("`", "'")}\`${after}`;
  const signs = [look.isStruck && "~~", look.isBold && "**", look.isItalic && "*"].filter(Boolean);
  const marked = `${signs.join("")}${escapeSigns(inside)}${signs.toReversed().join("")}`;
  return `${before}${marked}${after}`;
}
