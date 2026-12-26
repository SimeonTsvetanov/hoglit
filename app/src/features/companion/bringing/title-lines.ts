// The title on the cover that a book without a picture gets while it is on its way.

/** How many letters fit on a line, and how many lines on the cover. */
const LETTERS = 9;
const LINES = 3;

/** Divides a title into short lines. What does not fit is left out behind "…": the shelf shows the whole. */
export function titleLines(title: string): readonly string[] {
  const lines: string[] = [];
  for (const word of title.split(/\s+/).filter((one) => one !== "")) {
    const last = lines.at(-1);
    if (last !== undefined && last.length + 1 + word.length <= LETTERS) {
      lines[lines.length - 1] = `${last} ${word}`;
    } else lines.push(word);
  }
  const shown = lines.slice(0, LINES);
  return shown.map((line, at) => {
    const isCut = at === LINES - 1 && lines.length > LINES;
    return line.length > LETTERS || isCut ? `${line.slice(0, LETTERS - 1)}…` : line;
  });
}
