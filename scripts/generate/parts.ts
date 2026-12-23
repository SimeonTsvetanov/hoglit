// What several generated documents share: how one begins, and how a generated block is put into a written text.
import { ExpectedFailure } from "../shared/expected-failure.ts";

/** A generated part of a file that people write. */
export interface Block {
  /** The text that stands before the block, such as `<!-- gen:waves -->`. */
  readonly open: string;
  /** The text that stands after it. */
  readonly close: string;
  readonly body: string;
}

/** Returns the head of a generated document: its title, and where what it says comes from. */
export function introduce(title: string, sources: string): string {
  return `# ${title}\n\nWritten by \`pnpm generate\`; never edited by hand. ${sources}`;
}

/** Returns a block between two comments that a reader of the Markdown page does not see. */
export function markdownBlock(name: string, body: string): Block {
  return { open: `<!-- gen:${name} -->`, close: `<!-- /gen:${name} -->`, body };
}

/**
 * Returns the text of a file with a block replaced. All that people wrote around it stays.
 *
 * @throws {@link ExpectedFailure} when the marks of the block are not in the text, in this order.
 */
export function putBlock(path: string, text: string, { open, close, body }: Block): string {
  const start = text.indexOf(open);
  const end = text.indexOf(close, start);
  if (start === -1 || end === -1) {
    throw new ExpectedFailure(
      `${path} has no place for a generated block: write ${open} and, on a line below it, ${close}. The last working ` +
        "version is in git.",
    );
  }
  return `${text.slice(0, start + open.length)}\n${body}\n${text.slice(end)}`;
}
