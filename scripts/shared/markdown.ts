// Writes Markdown tables and lists. For the commands that generate a document.

/** Returns a table. Each row is one made by {@link renderRow}, so that a caller can sort rows or drop equal ones. */
export function renderTable(headings: readonly string[], rows: readonly string[]): string {
  return [renderRow(headings), `|${"---|".repeat(headings.length)}`, ...rows].join("\n");
}

/** Returns one row of a table. A `|` or a line break inside a cell is replaced: it would end the cell or the row. */
export function renderRow(cells: readonly string[]): string {
  return `| ${cells.map(escapeCell).join(" | ")} |`;
}

function escapeCell(cell: string): string {
  return cell.replaceAll("|", "\\|").replaceAll(/\r?\n/g, "<br>");
}

/** Returns texts as code, separated by commas, or a dash when there is none. */
export function renderList(texts: readonly string[]): string {
  return texts.length === 0 ? NOTHING : texts.map((text) => `\`${text}\``).join(", ");
}

/** Returns texts as a list, one on each line. */
export function renderBullets(texts: readonly string[]): string {
  return texts.map((text) => `- ${text}`).join("\n");
}

/** What a cell says when there is nothing to say. An empty cell would look forgotten. */
export const NOTHING = "—";
