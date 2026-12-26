// Writes a list of a MOBI, called INDX: a record that says how the lines are packed, one with the lines, and one with their texts.
import { fillHeader, join, writeNumber, writeOpenNumber } from "./big-numbers.ts";

/** One line of a list. */
export interface MadeLine {
  readonly name: string;
  /** By their number. Each can have several parts. */
  readonly values: Readonly<Record<number, readonly number[]>>;
}

const HEADER = 192;

/** Returns the records of a list. All lines have to fit into one: 60 KB. */
export function writeIndex(
  lines: readonly MadeLine[],
  texts: Uint8Array = new Uint8Array(),
): Uint8Array[] {
  const widths = new Map<number, number>();
  for (const { values } of lines) {
    for (const [number, parts] of Object.entries(values)) widths.set(Number(number), parts.length);
  }
  const tags = [...widths].map(([number, width], index) => ({ number, width, mask: 1 << index }));
  const table = join(
    ...tags.map(({ number, width, mask }) => Uint8Array.of(number, width, mask, 0)),
    Uint8Array.of(0, 0, 0, 1),
  );
  const written = lines.map(({ name, values }) => {
    const there = tags.filter(({ number }) => values[number] !== undefined);
    const bits = there.reduce((sum, { mask }) => sum | mask, 0);
    const numbers = there.flatMap(({ number }) => values[number] ?? []).map(writeOpenNumber);
    return join(Uint8Array.of(name.length), name, Uint8Array.of(bits), ...numbers);
  });
  const places: Uint8Array[] = [];
  let end = HEADER;
  for (const line of written) {
    places.push(writeNumber(end, 2));
    end += line.length;
  }
  const textCount = texts.length === 0 ? 0 : 1;
  return [
    join(
      headerOf({ 24: 1, 28: 65001, 36: lines.length, 52: textCount }),
      "TAGX",
      writeNumber(12 + table.length),
      writeNumber(1),
      table,
    ),
    join(headerOf({ 20: end, 24: lines.length }), ...written, "IDXT", ...places),
    ...(textCount === 0 ? [] : [texts]),
  ];
}

const headerOf = (fields: Readonly<Record<number, number>>): Uint8Array => {
  const header = fillHeader(HEADER, { 4: HEADER, ...fields });
  header.set(join("INDX"));
  return header;
};

/** Collects texts, and gives the place of each, as the lines name it. */
export function collectTexts(): {
  readonly add: (text: string) => number;
  readonly write: () => Uint8Array;
} {
  let texts = new Uint8Array();
  return {
    add: (text) => {
      const place = texts.length;
      const bytes = join(text);
      texts = Uint8Array.from(join(texts, writeOpenNumber(bytes.length), bytes));
      return place;
    },
    write: () => texts,
  };
}
