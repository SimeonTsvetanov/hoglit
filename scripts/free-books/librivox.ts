// Reads what LibriVox tells of its recordings, and what archive.org counts of them.
import type { ToldBook } from "./choose.ts";

interface Person {
  readonly first_name: string;
  readonly last_name: string;
  /** A year, or nothing, or something like "fl.1899". */
  readonly dod: string;
}

/** One recording, as the API of LibriVox describes it (librivox.org/api/info). */
export interface Recording {
  readonly title: string;
  /** In English: "English", "Bulgarian". */
  readonly language: string;
  readonly totaltimesecs: number;
  readonly authors: readonly Person[];
  readonly translators: readonly Person[];
  readonly genres: readonly { readonly name: string }[];
  /** The address of its page at archive.org, where the files are. */
  readonly url_iarchive: string;
}

const LANGUAGES: Readonly<Record<string, string>> = {
  English: "en",
  Bulgarian: "bg",
};

/** People whom the list has a second time, in other letters and without their years. */
const DEATHS: Readonly<Record<string, number>> = { "Йордан Йовков": 1937 };

/**
 * Turns the recordings into books. One in a language for which we have no list, or without a page at archive.org, is left out.
 *
 * @param downloads - How often archive.org was asked for each, by the name of its page.
 */
export function readRecordings(
  recordings: readonly Recording[],
  downloads: ReadonlyMap<string, number>,
): readonly ToldBook[] {
  return recordings.flatMap((recording) => {
    const { authors, translators, genres, totaltimesecs } = recording;
    const language = LANGUAGES[recording.language];
    const id = /\/details\/([\w.-]+)$/.exec(recording.url_iarchive)?.[1];
    if (language === undefined || id === undefined) return [];
    return [
      {
        id,
        language,
        title: tidyTitle(recording.title),
        author: nameOf(authors[0]),
        deaths: [...authors, ...translators].map(deathOf),
        much: Math.round(totaltimesecs / 60),
        shelves: genres.map(({ name }) => name),
        downloads: downloads.get(id) ?? 0,
      },
    ];
  });
}

const nameOf = (person: Person | undefined): string =>
  person ? `${person.first_name} ${person.last_name}`.replaceAll(/\s+/g, " ").trim() : "";

const deathOf = (person: Person): number | undefined =>
  /^-?\d{1,4}$/.test(person.dod) ? Number(person.dod) : DEATHS[nameOf(person)];

/** Without what tells one recording of a book from another: "(version 2)", "(dramatic reading)" stays. */
const tidyTitle = (title: string): string =>
  title
    .replaceAll(/\s*\((?:version|ver\.?)\s*\d+[^)]*\)/gi, "")
    .replaceAll(/\s+/g, " ")
    .trim();
