// Makes the list of blocks out of the clean tree of a chapter.
import { BLOCKS } from "../tree/element-names.ts";
import type { BookElement, BookNode } from "../tree/node.ts";
import {
  type Block,
  type Inline,
  type Look,
  PLAIN,
  type Role,
  type TableBlock,
  type TextBlock,
} from "./block.ts";
import { changeOf, type ClassLooks } from "./class-looks.ts";
import { LINE_BREAK, pushRun, tidyLine } from "./tidy-line.ts";

/** Where in the chapter the reading is. */
interface Around {
  readonly look: Look;
  readonly role: Role;
  readonly align: TextBlock["align"];
  readonly isQuote: boolean;
  /** How many lists stand around. */
  readonly depth: number;
}

/** What the elements of a line do to its look. */
const LOOKS: ReadonlyMap<string, Partial<Look>> = new Map<string, Partial<Look>>([
  ["b", { isBold: true }],
  ["strong", { isBold: true }],
  ["th", { isBold: true }],
  ["dt", { isBold: true }],
  ["i", { isItalic: true }],
  ["em", { isItalic: true }],
  ["cite", { isItalic: true }],
  ["dfn", { isItalic: true }],
  ["u", { isUnderlined: true }],
  ["ins", { isUnderlined: true }],
  ["s", { isStruck: true }],
  ["del", { isStruck: true }],
  ["code", { isCode: true }],
  ["kbd", { isCode: true }],
  ["samp", { isCode: true }],
  ["sup", { shift: "up" }],
  ["sub", { shift: "down" }],
]);
const PARAGRAPH: Role = { name: "paragraph" };

/** Lists the blocks of a chapter. A paragraph without a letter and without a picture is none. */
export function readBlocks(body: BookElement, looks: ClassLooks): readonly Block[] {
  const reader = createReader(looks);
  reader.visit(body, { look: PLAIN, role: PARAGRAPH, align: undefined, isQuote: false, depth: 0 });
  return reader.finish();
}

interface Reader {
  readonly visit: (element: BookElement, around: Around) => void;
  readonly finish: () => readonly Block[];
}

function createReader(looks: ClassLooks): Reader {
  const blocks: Block[] = [];
  let line: Inline[] = [];
  let ids: string[] = [];
  /** The items of lists that have their mark already. A second paragraph in one gets none. */
  const marked = new Set<Role>();
  const roleNow = (role: Role): Role => {
    if (role.name !== "item") return role;
    if (marked.has(role)) return { ...role, mark: "" };
    marked.add(role);
    return role;
  };
  /** Ends the paragraph that is open. */
  const close = ({ role, align, isQuote }: Around): void => {
    const content = role.name === "code" ? line : tidyLine(line);
    line = [];
    if (content.length === 0) return;
    blocks.push({ kind: "text", role: roleNow(role), content, ids, align, isQuote });
    ids = [];
  };
  const visitAll = (nodes: readonly BookNode[], around: Around): void => {
    for (const node of nodes) {
      if (typeof node === "string") pushRun(line, { kind: "run", text: node, look: around.look });
      else visit(node, around);
    }
  };
  const visitList = (list: BookElement, around: Around): void => {
    let number = Number(list.attributes.get("start") ?? 1);
    for (const node of list.content) {
      if (typeof node === "string") continue;
      const mark = list.name === "ol" ? `${String(number)}.` : "•";
      number += 1;
      const inside = { ...around, depth: around.depth + 1 };
      const role: Role = { name: "item", depth: inside.depth, mark };
      visit(node, { ...inside, role: node.name === "li" ? role : around.role });
    }
  };
  const visit = (element: BookElement, around: Around): void => {
    const { name, attributes, content } = element;
    if (name === "br") {
      pushRun(line, {
        kind: "run",
        text: around.role.name === "code" ? "\n" : LINE_BREAK,
        look: around.look,
      });
    }
    if (name === "img") line.push(pictureOf(attributes));
    // Drawings and formulas have no picture of their own; what is written in them is kept.
    const isBlock = BLOCKS.has(name) || name === "body" || name === "caption";
    if (isBlock) close(around);
    const id = attributes.get("id");
    if (id !== undefined) ids.push(id);
    const inside = insideOf(element, around, looks);
    if (name === "hr") blocks.push({ kind: "rule" });
    else if (name === "table") {
      blocks.push(readTable(element, { looks, around: inside, ids }));
      ids = [];
    } else if (name === "ul" || name === "ol") visitList(element, inside);
    else visitAll(content, inside);
    if (isBlock) close(inside);
  };
  return { visit, finish: () => blocks };
}

const pictureOf = (attributes: ReadonlyMap<string, string>): Inline => ({
  kind: "picture",
  name: attributes.get("data-picture") ?? "",
  alt: attributes.get("alt") ?? "",
});

const HEADING = /^h([1-6])$/;

function insideOf({ name, attributes }: BookElement, around: Around, looks: ClassLooks): Around {
  const change = changeOf(attributes, looks);
  const link = attributes.get("data-link") ?? around.look.link;
  return {
    ...around,
    look: { ...around.look, ...LOOKS.get(name), ...change.look, link },
    role: roleOf(name, around.role),
    align: change.align ?? around.align,
    isQuote: around.isQuote || name === "blockquote",
  };
}

function roleOf(name: string, around: Role): Role {
  const [, level] = HEADING.exec(name) ?? [];
  if (level !== undefined) return { name: "heading", level: Number(level) };
  return name === "pre" ? { name: "code" } : around;
}

function readTable(
  table: BookElement,
  {
    looks,
    around,
    ids,
  }: { readonly looks: ClassLooks; readonly around: Around; readonly ids: readonly string[] },
): TableBlock {
  const rows = rowsIn(table).map((row) => {
    const cells = row.content.filter((node) => typeof node !== "string");
    return {
      isHead: cells.length > 0 && cells.every(({ name }) => name === "th"),
      cells: cells.map((cell) => readCell(cell, looks, around)),
    };
  });
  return { kind: "table", rows: rows.filter(({ cells }) => cells.length > 0), ids };
}

function rowsIn(element: BookElement): readonly BookElement[] {
  return element.content.flatMap((node) => {
    if (typeof node === "string") return [];
    return node.name === "tr" ? [node] : rowsIn(node);
  });
}

/** A cell has one line. What was several paragraphs in it stands in several lines. */
function readCell(cell: BookElement, looks: ClassLooks, around: Around): readonly Inline[] {
  const reader = createReader(looks);
  reader.visit(
    { ...cell, name: "div" },
    { ...around, look: { ...around.look, isBold: cell.name === "th" } },
  );
  const line: Inline[] = [];
  for (const block of reader.finish()) {
    if (line.length > 0) pushRun(line, { kind: "run", text: "\n", look: PLAIN });
    for (const inline of inlinesOf(block)) {
      if (inline.kind === "run") pushRun(line, inline);
      else line.push(inline);
    }
  }
  return line;
}

/** What a block becomes in a cell. A table in a table is only its text. */
function inlinesOf(block: Block): readonly Inline[] {
  if (block.kind === "text") return block.content;
  if (block.kind === "table") return [{ kind: "run", text: tableText(block), look: PLAIN }];
  return [];
}

const tableText = ({ rows }: TableBlock): string =>
  rows
    .map(({ cells }) =>
      cells
        .map((cell) => cell.map((one) => (one.kind === "run" ? one.text : "")).join(""))
        .join("\t"),
    )
    .join("\n");
