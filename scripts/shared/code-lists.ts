// Finds the lists, tables, imports and doors in a file that people edit too. For the commands that add a line to such a
// file, or take one out.
import ts from "typescript";
import { isObject, parseObject, unusable } from "./json.ts";

/** A file of the repository as a command changes it. */
export interface EditedFile {
  /** Its path from the root. The messages name it, and its ending tells the parser which language it reads. */
  readonly path: string;
  readonly text: string;
}

/** A package.json, and the doors of its package apart from the rest. */
interface PackageDoors {
  readonly manifest: Readonly<Record<string, unknown>>;
  /** The object under `exports`: the name of each door, `./speech`, and the file behind it. */
  readonly doors: Readonly<Record<string, unknown>>;
}

/**
 * Finds the items of a list, or the properties of an object, that a constant of this name is written out with.
 *
 * @returns `undefined` when there is no such constant, or it is made in another way: by a call, or from another list.
 */
export function findItems(node: ts.Node, name: string): ts.NodeArray<ts.Node> | undefined {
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

/**
 * Returns the import statements at the top of a file, in its order, as places in the text. What a file imports in any
 * form is the question of `listImports` in scripts/structure/.
 */
export function listImportStatements(source: ts.SourceFile): readonly ts.ImportDeclaration[] {
  return source.statements.filter(ts.isImportDeclaration);
}

/**
 * Reads the doors of a package from the text of its package.json.
 *
 * @throws {@link ExpectedFailure} when the text is not such a file, or lists no doors.
 */
export function readDoors({ path, text }: EditedFile): PackageDoors {
  const source = { name: path, nextStep: "repair it; the last working version is in git" };
  const manifest = parseObject(text, source);
  const { exports: doors } = manifest;
  if (!isObject(doors)) throw unusable(source, 'has no list of doors under "exports"');
  return { manifest, doors };
}
