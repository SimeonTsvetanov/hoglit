// A change of a file, written as a block of diff: the form in which every programmer already reads changes.
import { ExpectedFailure } from "../shared/expected-failure.ts";

/** A block of diff. */
export interface Change {
  /** From the root of the repository. With a `*` it means every file that fits. */
  readonly path: string;
  /** The lines the file has to hold, exactly once. Without any, the file is new. */
  readonly before: readonly string[];
  /** The lines that stand in their place afterwards. */
  readonly after: readonly string[];
}

/**
 * Reads a block: `+++` and the path in the first line, then lines that begin with `+` (new), `-` (gone) or a space
 * (there already, to find the place).
 *
 * @param place - Where the block stands, for the message.
 * @throws {@link ExpectedFailure} when the block has another form.
 */
export function readChange(code: string, place: string): Change {
  const [head = "", ...lines] = code.replace(/\n$/, "").split("\n");
  const [, path] = /^\+\+\+ (\S+)$/.exec(head) ?? [];
  if (path === undefined) {
    throw new ExpectedFailure(
      `${place}: a block of diff begins with its file: +++ path/to/file.ts`,
    );
  }
  const stray = lines.find((line) => /^[^ +-]/.test(line));
  if (stray !== undefined) {
    throw new ExpectedFailure(
      `${place}: the line "${stray}" begins with none of "+", "-" and a space.`,
    );
  }
  const without = (mark: string): readonly string[] =>
    lines.filter((line) => !line.startsWith(mark)).map((line) => line.slice(1));
  return { path, before: without("+"), after: without("-") };
}

/**
 * Returns the new text of a file.
 *
 * @param text - What the file holds, or `undefined` when there is none.
 * @param path - The file. Not `change.path`, which can mean several.
 * @throws {@link ExpectedFailure} when the place is not there, or there more than once.
 */
export function applyChange(
  { before, after }: Change,
  text: string | undefined,
  path: string,
): string {
  if (before.length === 0) {
    if (text === undefined) return [...after, ""].join("\n");
    throw new ExpectedFailure(
      `${path} is there already. A block with only "+" makes a new file: add a line that stands around the new ones.`,
    );
  }
  if (text === undefined) {
    throw new ExpectedFailure(`${path} is not there, so nothing can be changed.`);
  }
  const lines = text.split("\n");
  const [start, ...others] = lines.flatMap((_, index) =>
    before.every((line, offset) => lines[index + offset] === line) ? [index] : [],
  );
  if (start === undefined || others.length > 0) {
    const problem =
      start === undefined
        ? 'does not hold these lines, one directly after the other. Bring the lines without "+" up to date'
        : "holds these lines more than once. Add a line that stands around the right place";
    throw new ExpectedFailure(`${path} ${problem}:\n${before.join("\n")}`);
  }
  return lines.toSpliced(start, before.length, ...after).join("\n");
}
