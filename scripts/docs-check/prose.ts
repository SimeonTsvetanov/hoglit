// Finds what people wrote for people: the text of a Markdown document, and the comments of every other file.
import { posix } from "node:path";
import ts from "typescript";
import { isSourcePath } from "../structure/paths.ts";
import { parseSource } from "../structure/repository.ts";

/** A block of code in Markdown, from a fence to the same fence. In a step of a list it is indented. */
const FENCED_CODE = /^[ \t]*(`{3,}|~{3,}).*?^[ \t]*\1/gms;
/**
 * The comments of the other files read as text, by the ending of the file. In SQL and JSONC a text in quotes is matched
 * as well, or the `//` of an address in it would start a comment. JSON is missing: it has no comments.
 */
const COMMENTS: Readonly<Record<string, RegExp>> = {
  ".jsonc": /"(?:[^"\\\n]|\\.)*"|(?<comment>\/\/[^\n]*|\/\*.*?\*\/)/gs,
  ".sql": /'[^']*'|(?<comment>--[^\n]*|\/\*.*?\*\/)/gs,
  ".yaml": /(?<=^|\s)(?<comment>#.*)/gm,
  ".yml": /(?<=^|\s)(?<comment>#.*)/gm,
};
/** What only marks a line as part of a comment. */
const COMMENT_MARKS = /^[ \t]*(?:\/\/+|\/\*+|\*(?!\/)|#+|--+)|\*\/$/gm;

/** Where a comment begins and ends in the text of its file. */
type CommentRange = Pick<ts.CommentRange, "pos" | "end">;

/**
 * Returns the text of a file with spaces in place of everything that is not prose.
 *
 * @remarks
 * Line breaks stay, so a position in the prose is the same position in the file, and a sentence that goes on over two
 * lines of comment is only interrupted by spaces.
 */
export function readProse(path: string, text: string): string {
  if (path.endsWith(".md")) return text.replace(FENCED_CODE, blank);
  const comments = isSourcePath(path)
    ? listComments(parseSource(path, text), text)
    : findComments(path, text);
  let prose = "";
  for (const { pos, end } of comments) {
    if (pos < prose.length) continue; // because the parser can name a comment twice, or in unfinished code a part of it
    prose += blank(text.slice(prose.length, pos));
    prose += text.slice(pos, end).replace(COMMENT_MARKS, blank);
  }
  return prose + blank(text.slice(prose.length));
}

function findComments(path: string, text: string): readonly CommentRange[] {
  const pattern = COMMENTS[posix.extname(path)];
  if (pattern === undefined) return [];
  return [...text.matchAll(pattern)].flatMap(({ index: pos, groups: { comment } = {} }) =>
    comment === undefined ? [] : [{ pos, end: pos + comment.length }],
  );
}

/**
 * Asks the parser what stands before each token, because in code a pattern cannot tell a comment from a text.
 *
 * @remarks
 * It does not ask at the text between two tags: the `//` of `<p>// no</p>` is shown to the reader.
 */
function listComments(source: ts.SourceFile, text: string): readonly CommentRange[] {
  const found: CommentRange[] = [];
  const visit = (node: ts.Node): void => {
    // TSDoc is part of the tree as well, but as a comment it stands before a token.
    if (ts.isJSDoc(node) || ts.isJsxText(node)) return;
    const parts = node.getChildren(source);
    parts.forEach(visit);
    if (parts.length > 0) return;
    found.push(
      ...(ts.getTrailingCommentRanges(text, node.pos) ?? []), // behind the token before it, in the same line
      ...(ts.getLeadingCommentRanges(text, node.pos) ?? []),
    );
  };
  visit(source);
  return found;
}

function blank(text: string): string {
  return text.replace(/[^\n]/g, " ");
}
