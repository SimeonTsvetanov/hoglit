// The lists of a made DOC: its styles, and where its notes, its places and its lists are.
import { type Bytes, fillPlaces, joinAll, little, wide } from "../little-numbers.ts";

/** Where the text begins in its stream. The beginning of the document is shorter. */
export const TEXT_AT = 2048;

/** A setting: its number, and its value in the bytes that it takes. */
export type DocSetting = readonly [name: number, ...value: readonly number[]];

/** How the depths of a list count: the number of a format, and a pattern such as "\\0.". */
export type DocList = readonly (readonly [format: number, pattern: string])[];

/** Writes settings one after another. */
export const writeSettings = (set: readonly DocSetting[]): Bytes =>
  joinAll(...set.flatMap(([name, ...value]) => [little(name, 2), Uint8Array.from(value)]));

/** The stream with the lists, and the beginning of the document, which says where each list lies. */
export class Tables {
  /** The stream with all lists. */
  bytes: Bytes = new Uint8Array();
  readonly #regions = new Map<number, readonly [from: number, length: number]>();

  /** Adds the list with a number. Some have more behind them that their length does not count. */
  add(number: number, list: Uint8Array, behind: Uint8Array = new Uint8Array()): void {
    this.#regions.set(number, [this.bytes.length, list.length]);
    this.bytes = joinAll(this.bytes, list, behind);
  }

  /** Where the marks of the notes stand, and where the text of each begins. */
  addNotes(
    notes: readonly { readonly at: number }[],
    end: number,
    starts: readonly number[],
  ): void {
    if (notes.length === 0) return;
    const marks = [...notes.map(({ at }) => little(at)), little(end)];
    this.add(2, joinAll(...marks, ...notes.map(() => little(1, 2))));
    this.add(3, joinAll(...starts.map((at) => little(at))));
  }

  /** The names of the places stand in one list, and where each is in another. */
  addPlaces(places: readonly { readonly name: string; readonly at: number }[], end: number): void {
    if (places.length === 0) return;
    const names = places.map(({ name }) => joinAll(little(name.length, 2), wide(name)));
    this.add(21, joinAll(little(0xffff, 2), little(places.length, 2), little(0, 2), ...names));
    const marks = [...places.map(({ at }) => little(at)), little(end)];
    this.add(22, joinAll(...marks, ...places.map((_, number) => little(number))));
  }

  /** How each list counts, and that each counts by its own plan. */
  addLists(lists: readonly DocList[]): void {
    if (lists.length === 0) return;
    const plans = lists.map((_, at) => fillPlaces(28, { 0: at + 7 }));
    const depths = lists.flatMap((levels) =>
      Array.from({ length: 9 }, (_, depth) => {
        const [format, pattern] = levels[depth] ?? [255, ""];
        const facts = fillPlaces(28, { 0: 1, 4: format });
        return joinAll(facts, little(pattern.length, 2), wide(pattern));
      }),
    );
    this.add(73, joinAll(little(lists.length, 2), ...plans), joinAll(...depths));
    const counted = lists.map((_, at) => fillPlaces(16, { 0: at + 7 }));
    this.add(74, joinAll(little(lists.length), ...counted));
  }

  /** Writes the beginning of the document, when all lists are there. */
  writeBeginning(flags: number, version: number, lengths: readonly number[]): Bytes {
    const beginning = new Uint8Array(TEXT_AT);
    beginning.set(little(0xa5ec, 2));
    beginning.set(little(version, 2), 2);
    beginning.set(little(flags, 2), 10);
    lengths.forEach((length, at) => {
      beginning.set(little(length), 76 + at * 4);
    });
    for (const [number, [from, length]] of this.#regions) {
      beginning.set(joinAll(little(from), little(length)), 154 + number * 8);
    }
    return beginning;
  }
}

/** The four styles: a text, two headings, and the title. Their names are in no language that the reader knows. */
export function writeStyles(): Bytes {
  const styles = [0, 1, 2, 62].map((number, at) => {
    const name = `Stil ${String(at)}`;
    const base = at === 0 ? 0xfff : 0;
    const style = joinAll(
      little(number, 2),
      little(1 + base * 16, 2),
      little(2, 2),
      little(0),
      little(name.length, 2),
      wide(`${name}\0`),
      joinAll(little(2, 2), little(at, 2)),
      // English, and bold for the headings.
      at === 1 || at === 2
        ? joinAll(
            little(7, 2),
            writeSettings([
              [0x0835, 1],
              [0x486d, 9, 8],
            ]),
            Uint8Array.of(0),
          )
        : joinAll(little(4, 2), writeSettings([[0x486d, 9, 8]])),
    );
    return joinAll(little(style.length, 2), style);
  });
  const head = joinAll(little(styles.length, 2), little(10, 2), new Uint8Array(14));
  return joinAll(little(head.length, 2), head, ...styles);
}
