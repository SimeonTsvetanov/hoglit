// Takes one line out of a file that other modules use too: an item of a list, an import, the doors of a package. The
// counterpart of scripts/scaffold/add-line.ts. The result goes into a copy that is thrown away, so it has to be right
// for the compiler and need not be beautiful: a comment beside the line may stay or go.
import ts from "typescript";
import {
  type EditedFile,
  findItems,
  listImportStatements,
  readDoors,
} from "../shared/code-lists.ts";
import { ExpectedFailure } from "../shared/expected-failure.ts";
import { parseSource } from "../structure/repository.ts";

/**
 * Returns the text without the items of a list, or the rows of a table, that hold a value.
 *
 * @param from - The constant that holds the list or the table, and the value as it is written there: `featureNotes`, or
 * `"feature.notes"` with its quotes. A row of a table is known by what stands behind its key.
 * @returns The same text when nothing holds the value.
 * @throws {@link ExpectedFailure} when the file has no such list.
 */
export function removeItems(
  file: EditedFile,
  { list, value }: { readonly list: string; readonly value: string },
): string {
  const items = findItems(parseSource(file.path, file.text), list);
  if (items === undefined) {
    throw new ExpectedFailure(
      `${file.path} has no \`const ${list}\` that is written out, so no line can be taken out of it. Write it out ` +
        "again, or correct its name and place in scripts/removal/plan-removal.ts.",
    );
  }
  const ranges = items.flatMap((item, index) =>
    valueOf(item) === value
      ? // The next item begins right behind the comma of this one; the list ends behind its last comma.
        [{ start: item.pos, end: items[index + 1]?.pos ?? items.end }]
      : [],
  );
  // From the last to the first, so that the places before a cut stay where the parser found them.
  return ranges.reduceRight((text, { start, end }) => cut(text, start, end), file.text);
}

/**
 * Returns the text without the import that brings a name.
 *
 * @throws {@link ExpectedFailure} when no import brings it.
 */
export function removeImport(file: EditedFile, name: string): string {
  const statement = listImportStatements(parseSource(file.path, file.text)).find((found) =>
    listNames(found).includes(name),
  );
  if (statement === undefined) {
    throw new ExpectedFailure(
      `${file.path} has no \`import { ${name} } from "…"\`, so it cannot be taken out. Import the module by the ` +
        "name of its manifest again.",
    );
  }
  return cut(file.text, statement.pos, statement.end);
}

/**
 * Returns the text of a package.json without the doors of one module: `./speech`, and what lies behind it, such as
 * `./speech/web` and `./speech/kit`.
 *
 * @throws {@link ExpectedFailure} when the package lists no doors.
 */
export function removeDoors(file: EditedFile, name: string): string {
  const { manifest, doors } = readDoors(file);
  const others = Object.entries(doors).filter(
    ([door]) => door !== `./${name}` && !door.startsWith(`./${name}/`),
  );
  return JSON.stringify({ ...manifest, exports: Object.fromEntries(others) });
}

function valueOf(item: ts.Node): string {
  return (ts.isPropertyAssignment(item) ? item.initializer : item).getText();
}

function listNames({ importClause }: ts.ImportDeclaration): readonly string[] {
  const names = importClause?.namedBindings;
  return names !== undefined && ts.isNamedImports(names)
    ? names.elements.map(({ name }) => name.text)
    : [];
}

function cut(text: string, start: number, end: number): string {
  return text.slice(0, start) + text.slice(end);
}
