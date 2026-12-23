// Reads the tables and samples of docs/adr/001-what-a-reader-keeps.md, and says where a sample and its table disagree.
// Text in, problems out; the two tests called stored-records-* read the page of the repository.
import { isObject } from "../../scripts/shared/json.ts";

/** One line of a table of fields. */
export interface FieldRow {
  readonly name: string;
  /** What the table says of its type, such as "whole number, seconds". */
  readonly type: string;
  /** Written in italics on the page. */
  readonly mayBeMissing: boolean;
}

/** One sample with the table of fields that stands above it. */
export interface Sample {
  readonly kind: string;
  readonly fields: readonly FieldRow[];
  readonly record: Readonly<Record<string, unknown>>;
}

/** What the page says about the records, field by field. */
export interface RecordsPage {
  readonly samples: readonly Sample[];
  /** The fields of a `Locator`, which has a table and no record of its own. */
  readonly locatorFields: readonly FieldRow[];
}

/** A table of fields, or a sample: a block of JSON with the name of its kind behind the word `json`. */
const TABLE_OR_SAMPLE =
  /^\| Field(?<locator> of a `Locator`)? \| Type and unit \|.*\n\|[-|]+\n(?<rows>(?:\|.*\n)+)|^```json (?<kind>\w+)\n(?<json>[\s\S]*?)^```$/gm;
const FIELD_ROW = /^\| (?<italics>\*?)`(?<name>\w+)`\*? \| (?<type>[^|]+) \|/;
/** One field inside a type such as "object: `name` text, *`number`* number". */
const INNER_FIELD = /(?<italics>\*?)`(?<name>\w+)`\*? (?<type>[^,;]+)/g;

const isText = (value: unknown): boolean => typeof value === "string" && value !== "";
const isWhole = (value: unknown): boolean => Number.isInteger(value);

/** The words with which a type on the page may begin, and what each means. */
const TYPES: readonly (readonly [word: string, fits: (value: unknown) => boolean])[] = [
  // It stands before "text", because the first words that fit decide.
  ["text that may be empty", (value) => typeof value === "string"],
  ["text", isText],
  ["whole number", isWhole],
  // A second has ten digits today and thirteen in milliseconds: a moment in the wrong unit is found.
  ["moment", (value) => isWhole(value) && String(value).length === 13],
  ["number", (value) => typeof value === "number"],
  ["yes or no", (value) => typeof value === "boolean"],
  ["list", (value) => Array.isArray(value)],
  ["object", isObject],
  ["place", (value) => isObject(value) && "charactersBefore" in value],
];

function readFields(rows: string): readonly FieldRow[] {
  return rows
    .trimEnd()
    .split("\n")
    .map((row) => {
      const { italics, name, type } = FIELD_ROW.exec(row)?.groups ?? {};
      if (name === undefined || type === undefined) {
        throw new Error(
          `This row of a table of fields cannot be read. Write | \`name\` | type | why |: ${row}`,
        );
      }
      return { name, type, mayBeMissing: italics === "*" };
    });
}

/** Reads every sample of the page and gives it the table of fields that stands last before it. */
export function readRecordsPage(page: string): RecordsPage {
  const samples: Sample[] = [];
  let fields: readonly FieldRow[] = [];
  let locatorFields: readonly FieldRow[] = [];
  for (const { groups = {} } of page.matchAll(TABLE_OR_SAMPLE)) {
    const { locator, rows, kind, json } = groups;
    if (rows !== undefined && locator !== undefined) locatorFields = readFields(rows);
    else if (rows !== undefined) fields = readFields(rows);
    if (kind === undefined || json === undefined) continue;
    const record: unknown = JSON.parse(json);
    if (!isObject(record)) throw new Error(`The sample of "${kind}" is no object. Write { … }.`);
    samples.push({ kind, fields, record });
  }
  return { samples, locatorFields };
}

/** Returns the fields that the type of an object names, such as those of a cover. */
export function readInnerFields(type: string): readonly FieldRow[] {
  if (!type.startsWith("object:")) return [];
  return [...type.matchAll(INNER_FIELD)].map(({ groups = {} }) => ({
    name: groups["name"] ?? "",
    type: groups["type"] ?? "",
    mayBeMissing: groups["italics"] === "*",
  }));
}

function findProblemsOf({ name, type, mayBeMissing }: FieldRow, value: unknown): readonly string[] {
  if (value === undefined) {
    return mayBeMissing ? [] : [`has no "${name}", which its table says is always there`];
  }
  const fits = TYPES.find(([word]) => type.startsWith(word))?.[1];
  if (fits === undefined) return [`has a type for "${name}" that this test does not know: ${type}`];
  if (value === null && type.includes("null")) return [];
  if (!fits(value)) {
    return [`holds ${JSON.stringify(value)} in "${name}", but its table says: ${type}`];
  }
  const inner = readInnerFields(type);
  if (inner.length === 0 || !isObject(value)) return [];
  return findDifferences(value, inner).map((problem) => `in "${name}" ${problem}`);
}

/** Lists where a record, or an object inside one, differs from its table. */
export function findDifferences(
  record: Readonly<Record<string, unknown>>,
  fields: readonly FieldRow[],
): readonly string[] {
  const known = new Set(["id", "version", ...fields.map(({ name }) => name)]);
  const unknown = Object.keys(record).filter((name) => !known.has(name));
  return [
    ...unknown.map((name) => `has "${name}", which its table does not name`),
    ...fields.flatMap((field) => findProblemsOf(field, record[field.name])),
  ];
}

/** Reads the rows between a heading and the next one: what stands in backticks in each cell. */
export function readTableBelow(
  page: string,
  heading: string,
): readonly (readonly (readonly string[])[])[] {
  const [, rest = ""] = page.split(`\n### ${heading}\n`);
  const [section = ""] = rest.split("\n### ");
  return section
    .split("\n")
    .filter((line) => line.startsWith("| `"))
    .map((row) =>
      row
        .split("|")
        .slice(1, -1)
        .map((cell) => [...cell.matchAll(/`([^`]+)`/g)].map(([, name = ""]) => name)),
    );
}
