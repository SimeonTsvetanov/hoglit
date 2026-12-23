// Lists what a file gives away: the names, and whether each is explained where it is declared.
import ts from "typescript";

/** One name that others can import from a file. */
export interface ExportedName {
  readonly name: string;
  /** Its position in the text of the file. */
  readonly index: number;
  /** Whether it is gone when the types are removed. */
  readonly isType: boolean;
  /** Whether a sentence of TSDoc stands above it. `undefined` when it is declared in another file. */
  readonly isExplained: boolean | undefined;
}

/** A name at the top of a file, together with the statement that declares it. */
interface Declaration {
  readonly name: ts.Identifier;
  readonly statement: ts.Statement;
}

/** An exported name before it is known where it is declared. */
interface Offer {
  readonly name: ts.ModuleExportName;
  readonly isType: boolean;
  /** Its name inside the file. `undefined` in `export { a } from "./a.ts"`, which declares nothing here. */
  readonly ownName: string | undefined;
}

/**
 * Returns the names that a parsed file exports, each once.
 *
 * @remarks
 * `export * …` and `export default <value>` are not in the list; lint refuses them. A default export that declares a
 * name, as in `export default function a() {}`, is.
 */
export function listExports(source: ts.SourceFile): readonly ExportedName[] {
  const declarations = source.statements.flatMap(readDeclarations);
  const offers = [
    ...declarations.filter(({ statement }) => isExported(statement)).map(offerDeclaration),
    ...source.statements.filter(ts.isExportDeclaration).flatMap(readExportList),
  ];
  return offers.flatMap(({ name, ownName }, index) => {
    // An overload declares one name several times, and a type may share its name with a value.
    const same = offers.filter((offer) => offer.name.text === name.text);
    if (offers.findIndex((offer) => offer.name.text === name.text) < index) return [];
    const own = declarations.filter((declaration) => declaration.name.text === ownName);
    return [
      {
        name: name.text,
        index: name.getStart(source),
        isType: same.every(({ isType }) => isType),
        isExplained:
          own.length === 0 ? undefined : own.some(({ statement }) => hasSentence(statement)),
      },
    ];
  });
}

function readDeclarations(statement: ts.Statement): readonly Declaration[] {
  const names = ts.isVariableStatement(statement)
    ? statement.declarationList.declarations.flatMap(({ name }) => listNames(name))
    : listNames(readName(statement));
  return names.map((name) => ({ name, statement }));
}

function readName(statement: ts.Statement): ts.Identifier | undefined {
  const isNamed =
    ts.isFunctionDeclaration(statement) ||
    ts.isClassDeclaration(statement) ||
    ts.isInterfaceDeclaration(statement) ||
    ts.isTypeAliasDeclaration(statement) ||
    ts.isEnumDeclaration(statement);
  return isNamed ? statement.name : undefined;
}

/** Returns the names in `a`, or in a pattern such as `{ a, b: [c] }`. */
function listNames(name: ts.BindingName | undefined): readonly ts.Identifier[] {
  if (name === undefined) return [];
  if (ts.isIdentifier(name)) return [name];
  return name.elements.flatMap((element) =>
    ts.isBindingElement(element) ? listNames(element.name) : [],
  );
}

function isExported(statement: ts.Statement): boolean {
  const modifiers = ts.canHaveModifiers(statement) ? ts.getModifiers(statement) : undefined;
  return modifiers?.some(({ kind }) => kind === ts.SyntaxKind.ExportKeyword) ?? false;
}

function offerDeclaration({ name, statement }: Declaration): Offer {
  const isType = ts.isInterfaceDeclaration(statement) || ts.isTypeAliasDeclaration(statement);
  return { name, isType, ownName: name.text };
}

/** Reads `export { a, type B, c as d }`, with or without `from`. */
function readExportList(statement: ts.ExportDeclaration): readonly Offer[] {
  const { exportClause, isTypeOnly, moduleSpecifier } = statement;
  if (exportClause === undefined || !ts.isNamedExports(exportClause)) return [];
  return exportClause.elements.map((element) => ({
    name: element.name,
    isType: isTypeOnly || element.isTypeOnly,
    ownName:
      moduleSpecifier === undefined ? (element.propertyName ?? element.name).text : undefined,
  }));
}

function hasSentence(statement: ts.Statement): boolean {
  return ts
    .getJSDocCommentsAndTags(statement)
    .some((doc) => ts.isJSDoc(doc) && Boolean(ts.getTextOfJSDocComment(doc.comment)?.trim()));
}
