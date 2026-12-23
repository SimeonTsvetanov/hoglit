// Adds one line to a file that people edit too: an import, an item of a list, a door of a package, a setting, a line of a card. The place is found
// with the TypeScript parser and not by searching the text, so a comment, a new item or another way to break the lines
// does not mislead it.
import ts from "typescript";
import { ExpectedFailure } from "../shared/expected-failure.ts";
import { isObject, parseObject, unusable } from "../shared/json.ts";
import type { AwaitedFinding } from "../structure/config.ts";
import type { RepositoryFiles } from "./draft.ts";

/** A file of the repository as a draft changes it. */
export interface EditedFile {
  /** Its path from the root. The messages name it, and its ending tells the parser which language it reads. */
  readonly path: string;
  readonly text: string;
}

/** What {@link addItem} adds, and where. */
interface NewItem {
  /** The name of the constant that holds the list or the object: `MODULES`. */
  readonly list: string;
  /** The code of the item, without a comma. */
  readonly item: string;
  /** What names the item among the others: the key of a property. Left out, it is the item itself. */
  readonly key?: string;
  /** Says whether an item that is there belongs before the new one. Without it, the new one goes to the end. */
  readonly isBefore?: (existing: string) => boolean;
}

/** What {@link addImport} adds: `import {names} from "{address}";`. */
interface NewImport {
  /** What stands before `from`: `{ notesRoute }`, or `copy002` for a JSON file. */
  readonly names: string;
  readonly address: string;
}

/**
 * Lists a new file where the repository looks for it: adds its import, and its item to the list.
 *
 * @returns The path of the changed file with its new text, as `Draft.changedFiles` takes it.
 * @throws {@link ExpectedFailure} when {@link addItem} or {@link addImport} refuses.
 */
export function addToList(
  files: RepositoryFiles,
  { path, ...added }: NewItem & NewImport & Pick<EditedFile, "path">,
): Readonly<Record<string, string>> {
  const text = addItem({ path, text: files.read(path) }, added);
  return { [path]: addImport({ path, text }, added) };
}

/**
 * Returns the text with one more item in a list or an object.
 *
 * @remarks
 * The item goes after the last one that belongs before it, and to the start when there is none. So a sorted list stays
 * sorted, groups stay together, and in a list without an order no other item moves.
 *
 * @throws {@link ExpectedFailure} when the file has no such list, or the item is in it.
 */
export function addItem(
  { path, text }: EditedFile,
  { list, item, key = item, isBefore = () => true }: NewItem,
): string {
  const items = findItems(parse(path, text), list);
  if (items === undefined) {
    throw new ExpectedFailure(
      `${path} has no \`const ${list}\` that is written out as a list, so nothing can be added to it. Write it as ` +
        `\`const ${list} = […]\` again, or add this by hand: ${item}`,
    );
  }
  if (items.some((node) => keyOf(node) === key)) {
    throw new ExpectedFailure(
      `${path} has ${key} in ${list} already. Remove it, or choose another name. Nothing was written.`,
    );
  }
  const index = items.findLastIndex((node) => isBefore(node.getText()));
  const before = items[index];
  if (before === undefined) return insertLine(text, items.pos, `${item},`);
  // The next item begins right after the comma; the list ends after its last comma, when there is one.
  const afterComma = items[index + 1]?.pos ?? (items.hasTrailingComma ? items.end : undefined);
  if (afterComma !== undefined) return insertLine(text, afterComma, `${item},`);
  return insertLine(`${text.slice(0, before.end)},${text.slice(before.end)}`, before.end + 1, item);
}

/**
 * Returns the text with one more import. It goes after the last one whose address comes before its own in the alphabet;
 * packages come before files of our own.
 *
 * @throws {@link ExpectedFailure} when the file imports nothing yet.
 */
export function addImport({ path, text }: EditedFile, { names, address }: NewImport): string {
  const statement = `import ${names} from "${address}";`;
  const imports = listImports(parse(path, text));
  const [first] = imports;
  if (first === undefined) {
    throw new ExpectedFailure(
      `${path} has no import to put another one beside. Add by hand: ${statement}`,
    );
  }
  const before = imports.findLast(
    ({ moduleSpecifier }) => sortKeyOf(moduleSpecifier.getText().slice(1, -1)) < sortKeyOf(address),
  );
  if (before !== undefined) return insertLine(text, before.end, statement);
  const start = first.getStart();
  return `${text.slice(0, start)}${statement}\n${text.slice(start)}`;
}

/**
 * Returns the text of a package.json with one more door under `exports`, in the order of the alphabet.
 *
 * @param door - The name an import uses after the name of the package, and the file behind it.
 * @throws {@link ExpectedFailure} when there is such a door, or `exports` does not list doors.
 */
export function addDoor(
  { path, text }: EditedFile,
  door: { readonly name: string; readonly file: string },
): string {
  const source = { name: path, nextStep: "repair it; the last working version is in git" };
  const manifest = parseObject(text, source);
  const { exports: doors } = manifest;
  if (!isObject(doors)) throw unusable(source, 'has no list of doors under "exports"');
  if (door.name in doors) {
    throw new ExpectedFailure(
      `${path} has a door "${door.name}" already. Remove it when nothing is behind it, or choose another name. ` +
        "Nothing was written.",
    );
  }
  const entries = Object.entries(doors);
  const index = entries.findLastIndex(([name]) => name < door.name) + 1;
  const exports = Object.fromEntries(entries.toSpliced(index, 0, [door.name, door.file]));
  return JSON.stringify({ ...manifest, exports });
}

/**
 * Returns the text of the settings of `pnpm structure` with one more finding that waits for a coming task.
 *
 * @throws {@link ExpectedFailure} when the settings hold no list `awaited`.
 */
export function addAwaited({ path, text }: EditedFile, finding: AwaitedFinding): string {
  const source = { name: path, nextStep: "repair it; the last working version is in git" };
  const settings = parseObject(text, source);
  const { awaited } = settings;
  if (!Array.isArray(awaited)) throw unusable(source, 'has no list "awaited"');
  return JSON.stringify({ ...settings, awaited: [...(awaited as unknown[]), finding] });
}

/**
 * Returns the text of a module card with one more line at the end of a part.
 *
 * @param heading - The heading of the part, as in `CARD_HEADINGS`.
 * @throws {@link ExpectedFailure} when the card has no such heading.
 */
export function addToCard({ path, text }: EditedFile, heading: string, line: string): string {
  const start = text.indexOf(`## ${heading}\n`);
  if (start === -1) {
    throw new ExpectedFailure(
      `${path} has no "## ${heading}", so nothing can be added to it. Bring the heading back. Nothing was written.`,
    );
  }
  const next = text.indexOf("\n## ", start);
  const part = text.slice(start, next === -1 ? undefined : next);
  return `${text.slice(0, start)}${part.trimEnd()}\n${line}\n${next === -1 ? "" : text.slice(next)}`;
}

function parse(path: string, text: string): ts.SourceFile {
  return ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
}

/** Finds the items of a list, or the properties of an object, that a constant of this name is written out with. */
function findItems(node: ts.Node, name: string): ts.NodeArray<ts.Node> | undefined {
  if (ts.isVariableDeclaration(node) && node.name.getText() === name) {
    return itemsOf(node.initializer);
  }
  return ts.forEachChild(node, (child) => findItems(child, name));
}

function itemsOf(value: ts.Expression | undefined): ts.NodeArray<ts.Node> | undefined {
  if (value === undefined) return undefined;
  if (ts.isArrayLiteralExpression(value)) return value.elements;
  if (ts.isObjectLiteralExpression(value)) return value.properties;
  // `[…] as const satisfies readonly AppModule[]` holds the list one or two levels down.
  if (ts.isAsExpression(value) || ts.isSatisfiesExpression(value)) return itemsOf(value.expression);
  return undefined;
}

/** A property is known by its key, whatever its value is: an object cannot hold the same key twice. */
function keyOf(node: ts.Node): string {
  return (ts.isPropertyAssignment(node) ? node.name : node).getText();
}

function listImports(source: ts.SourceFile): readonly ts.ImportDeclaration[] {
  return source.statements.filter(ts.isImportDeclaration);
}

/**
 * `0` stands before every package and `1` before every path of our own, so that comparing two texts keeps the groups.
 */
function sortKeyOf(address: string): string {
  return `${address.startsWith(".") ? "1" : "0"}${address}`;
}

/**
 * Puts a line at a place, after a comment that ends the line there: such a comment belongs to what stands before it. A
 * comment with code behind it on its line belongs to that code.
 */
function insertLine(text: string, place: number, line: string): string {
  const comment = ts
    .getTrailingCommentRanges(text, place)
    ?.findLast(({ end }) => /^[ \t]*(\r?\n|$)/.test(text.slice(end)));
  const at = comment?.end ?? place;
  return `${text.slice(0, at)}\n${line}${text.slice(at)}`;
}
