// Finds every import a file writes down. The TypeScript parser does the reading: a text search would miss an
// import split over lines and would find one inside a comment or a text. `/// <reference … />` is not read here: lint
// refuses it everywhere.
import ts from "typescript";

/**
 * How an import is written, as far as a rule cares.
 *
 * - `code`: loads the other file when the program runs.
 * - `type`: is gone after the types are removed, so it cannot close a cycle.
 * - `address`: `new URL("./worker.ts", import.meta.url)`, a file named by where it lies.
 * - `computed`: the whole path does not stand there, so nobody can say what it loads.
 */
export type ImportForm = "code" | "type" | "address" | "computed";

/** One import as it stands in the file. */
export interface WrittenImport {
  /** The text between the quotes; for a `computed` import, the expression. */
  readonly specifier: string;
  readonly form: ImportForm;
  /** Starts at 1, as in an editor. */
  readonly line: number;
}

/** An import before its text is read: the expression that names the other file. */
interface Reference {
  readonly name: ts.Node;
  readonly form: ImportForm;
}

/** Returns every import of a parsed file, in the order in which they stand. */
export function listImports(source: ts.SourceFile): readonly WrittenImport[] {
  const found: WrittenImport[] = [];
  const visit = (node: ts.Node): void => {
    found.push(...readReferences(node).map((reference) => describe(reference, source)));
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

function readReferences(node: ts.Node): readonly Reference[] {
  if (ts.isImportDeclaration(node)) {
    // `import { type A }` still loads the file; only `import type { A }` disappears.
    const isType = node.importClause?.phaseModifier === ts.SyntaxKind.TypeKeyword;
    return [{ name: node.moduleSpecifier, form: isType ? "type" : "code" }];
  }
  if (ts.isExportDeclaration(node) && node.moduleSpecifier !== undefined) {
    return [{ name: node.moduleSpecifier, form: node.isTypeOnly ? "type" : "code" }];
  }
  if (ts.isExternalModuleReference(node)) return [{ name: node.expression, form: "code" }];
  if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) {
    return [{ name: node.argument.literal, form: "type" }];
  }
  if (ts.isCallExpression(node)) return readCall(node);
  if (ts.isNewExpression(node)) return readAddress(node);
  return [];
}

/** Reads `import(…)`, `require(…)`, `import.meta.resolve(…)` and Vite's `import.meta.glob(…)`. */
function readCall({
  expression,
  arguments: [first, options],
}: ts.CallExpression): readonly Reference[] {
  if (first === undefined) return [];
  const isLoad =
    expression.kind === ts.SyntaxKind.ImportKeyword ||
    (ts.isIdentifier(expression) && expression.text === "require") ||
    isImportMeta(expression, "resolve");
  if (isLoad) return [{ name: first, form: "code" }];
  if (!isImportMeta(expression, "glob")) return [];
  if (options !== undefined && !isWithoutBase(options)) return [{ name: options, form: "code" }];
  const patterns = ts.isArrayLiteralExpression(first) ? [...first.elements] : [first];
  // A pattern that starts with "!" takes files away.
  return patterns
    .filter((pattern) => !(ts.isStringLiteralLike(pattern) && pattern.text.startsWith("!")))
    .map((name) => ({ name, form: "code" }));
}

/**
 * Says whether the options of a glob leave its patterns alone. The option `base` lets them start in another folder,
 * so "./*.ts" could mean the files of another layer. Only plain keys count, since anything else could hide a `base`.
 */
function isWithoutBase(options: ts.Expression): boolean {
  return (
    ts.isObjectLiteralExpression(options) &&
    options.properties.every(
      ({ name }) => name !== undefined && ts.isIdentifier(name) && name.text !== "base",
    )
  );
}

/** Reads `new URL("./worker.ts", import.meta.url)`. */
function readAddress(node: ts.NewExpression): readonly Reference[] {
  const [address, base] = node.arguments ?? [];
  if (address === undefined || base === undefined) return [];
  const isUrl = ts.isIdentifier(node.expression) && node.expression.text === "URL";
  return isUrl && isImportMeta(base, "url") ? [{ name: address, form: "address" }] : [];
}

function isImportMeta(node: ts.Node, property: "glob" | "resolve" | "url"): boolean {
  return (
    ts.isPropertyAccessExpression(node) &&
    node.name.text === property &&
    ts.isMetaProperty(node.expression)
  );
}

function describe({ name, form }: Reference, source: ts.SourceFile): WrittenImport {
  const line = source.getLineAndCharacterOfPosition(name.getStart(source)).line + 1;
  if (!ts.isStringLiteralLike(name)) {
    return { specifier: name.getText(source), form: "computed", line };
  }
  // An address without a dot, "worker.ts", also starts at the file's own folder.
  const isBare = form === "address" && !/^[./]|:/.test(name.text);
  return { specifier: isBare ? `./${name.text}` : name.text, form, line };
}
