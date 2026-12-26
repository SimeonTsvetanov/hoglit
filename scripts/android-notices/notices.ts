// The notices of the libraries of Google: which libraries they are, and how the notices of all of them become one text.
import { ExpectedFailure } from "../shared/expected-failure.ts";

/** The two files that such a library has inside: all texts in one, and where each begins. */
export interface NoticeFiles {
  /** Every text behind the other, in bytes, because the places are counted in bytes. */
  readonly texts: Buffer;
  /** As JSON: name → place. */
  readonly places: string;
}

/** A piece of `texts`. */
interface Place {
  readonly start: number;
  readonly length: number;
}

const LINE = "-".repeat(80);

/** Returns where Google's store has the file of a library that is named "group:name:version". */
export function addressOf(library: string): string {
  const [group = "", name = "", version = ""] = library.split(":");
  const folder = `${group.replaceAll(".", "/")}/${name}/${version}`;
  return `https://dl.google.com/android/maven2/${folder}/${name}-${version}.aar`;
}

/**
 * Returns one text with every notice once. Its first line names the libraries, so that the build of the app notices when it no
 * longer fits them (`app/build/android-libraries.ts`).
 *
 * @throws ExpectedFailure when a library names a place that its texts do not have.
 */
export function joinNotices(files: ReadonlyMap<string, NoticeFiles>): string {
  const namesOf = new Map<string, Set<string>>();
  for (const [library, { texts, places }] of files) {
    for (const [name, place] of readPlaces(places)) {
      const text = texts
        .subarray(place.start, place.start + place.length)
        .toString("utf8")
        .trim();
      if (text === "") throw new ExpectedFailure(`${library} has no text for "${name}".`);
      namesOf.set(text, (namesOf.get(text) ?? new Set()).add(name));
    }
  }
  const blocks = [...namesOf]
    .map(([text, names]) => `${LINE}\n${[...names].sort().join(", ")}\n${LINE}\n\n${text}`)
    .sort();
  return `${[...files.keys()].join(" ")}\n\n${blocks.join("\n\n")}\n`;
}

function readPlaces(places: string): readonly (readonly [string, Place])[] {
  // because Google's own plugin for licences reads the same form: a name with `start` and `length`
  return Object.entries(JSON.parse(places) as Readonly<Record<string, Place>>);
}
