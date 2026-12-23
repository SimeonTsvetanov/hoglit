// Reads our changes to a copied library out of its CHANGES.md and makes them. The document is the only place where a change
// stands: what a person reads there is what the app runs.
import { ExpectedFailure } from "../shared/expected-failure.ts";

/** One place in one file that we change. A change with a name can have several. */
export interface ChangedPlace {
  readonly file: string;
  /** The name of the change, from its heading. */
  readonly change: string;
  /** Whole lines as they are. */
  readonly before: readonly string[];
  /** The lines that take their place. There may be none. */
  readonly after: readonly string[];
}

/** A heading with the name of a file, one with the name of a change, or a block with a diff. */
const PART = /^## (?<file>.+)$|^### (?<change>.+)$|^```diff\n(?<diff>[\s\S]*?)^```$/gm;
/** The beginning or the end of any block, also of one that {@link PART} does not take for a diff. */
const FENCE = /^[ \t]*(?:```|~~~).*$/m;

/**
 * Returns every changed place, in the order of the document.
 *
 * @throws {@link ExpectedFailure} when a change stands under no file or has no diff, when a line of a diff has no sign, or
 * when a block is written so that it would be passed over.
 */
export function parseChanges(text: string): readonly ChangedPlace[] {
  // On a computer with Windows an editor, or Git, may have changed the line breaks.
  const document = text.replaceAll("\r\n", "\n");
  refuseStrayFence(document);
  const places: ChangedPlace[] = [];
  const names = new Set<string>();
  let file: string | undefined;
  let change: string | undefined;
  for (const { groups = {} } of document.matchAll(PART)) {
    if (groups["file"] !== undefined) {
      file = groups["file"];
      change = undefined;
    } else if (groups["change"] !== undefined) {
      change = groups["change"];
      if (names.has(change)) throw refuse(change, "stands there twice: give one another name");
      names.add(change);
    } else if (file === undefined || change === undefined) {
      throw refuse("a diff", 'needs a heading "## <file>" and a heading "### <name>" above it');
    } else {
      places.push({ file, change, ...readDiff(groups["diff"] ?? "", change) });
    }
  }
  const empty = [...names].find((name) => !places.some((place) => place.change === name));
  if (empty !== undefined) throw refuse(empty, "has no block that begins with ```diff: write one");
  return places;
}

/**
 * Makes changes in the text of a file, one after the other.
 *
 * @param text - The text of the untouched file.
 * @param places - Its changed places. One may rest on what an earlier one wrote.
 * @throws {@link ExpectedFailure} when the lines of a place do not stand in the text exactly once.
 */
export function applyChanges(text: string, places: readonly ChangedPlace[]): string {
  return places.reduce((current, { change, before, after }) => {
    // With a line break around both, only whole lines fit.
    const whole = `\n${current}\n`;
    const lines = before.join("\n");
    const wanted = `\n${lines}\n`;
    const start = whole.indexOf(wanted);
    if (start === -1) {
      throw refuse(change, `looks for lines that are not in the file. Compare them:\n${lines}`);
    }
    if (start !== whole.lastIndexOf(wanted)) {
      throw refuse(
        change,
        `looks for lines that are in the file more than once. Add a neighbour that tells them apart:\n${lines}`,
      );
    }
    // Each new line brings its own line break, so that no line at all leaves no empty one behind.
    const added = after.map((line) => `${line}\n`).join("");
    const end = start + wanted.length;
    return `${whole.slice(0, start)}\n${added}${whole.slice(end)}`.slice(1, -1);
  }, text);
}

function readDiff(diff: string, change: string): Pick<ChangedPlace, "before" | "after"> {
  const lines = diff.split("\n").slice(0, -1);
  // An editor may take away the space of an empty line, which has nothing else on it.
  const stranger = lines.find((line) => !/^([-+ ]|$)/.test(line));
  if (stranger !== undefined) {
    throw refuse(change, `has a line without "-", "+" or a space in front: ${stranger}`);
  }
  const without = (sign: string): readonly string[] =>
    lines.filter((line) => !line.startsWith(sign)).map((line) => line.slice(1));
  const before = without("+");
  // Without a line to look for, nobody could say where the new ones go. An empty line looks like every other one.
  if (before.join("") === "") {
    throw refuse(change, "names no line with a text that is there already: add one");
  }
  return { before, after: without("-") };
}

/** Refuses a block with a slip in its fence, such as a space at the end: its change would be left out without a word. */
function refuseStrayFence(document: string): void {
  const [stray] = FENCE.exec(document.replace(PART, "")) ?? [];
  if (stray === undefined) return;
  throw refuse(
    `the line "${stray}"`,
    "begins or ends no diff that can be read: write ```diff and ``` alone on their lines, with no space around them",
  );
}

function refuse(change: string, problem: string): ExpectedFailure {
  return new ExpectedFailure(`CHANGES.md: ${change} ${problem}`);
}
