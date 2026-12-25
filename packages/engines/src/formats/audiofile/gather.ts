// Which files belong to one book, and in which order they are heard.
import {
  FIRST_BYTES,
  type GatheredFile,
  type NamedFile,
  type SoundOpener,
} from "@app/core/contracts";
import { bundleFiles } from "./bundle.ts";
import { isZip } from "./knows-sound.ts";
import { readTags, type SoundTags } from "./read-tags.ts";
import { openZip } from "./zip-of-sounds.ts";

/** A sound, and what it says about itself. */
interface TaggedFile {
  readonly file: NamedFile;
  readonly tags: SoundTags;
}

/** Files that make one book. */
type Group = readonly TaggedFile[];

const byName = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

/** Makes one file of each book (`SoundOpener` says what is promised). */
export const gatherSounds: SoundOpener["gather"] = async (files) => {
  const gathered: GatheredFile[] = [];
  const loose: TaggedFile[] = [];
  for (const file of files) {
    const alone: GatheredFile = { file, madeOf: [file] };
    const beginning = await file.read(0, FIRST_BYTES);
    if (beginning.ok && isZip(beginning.value)) {
      gathered.push({ ...alone, file: await unwrapZip(file) });
      continue;
    }
    // One file is a book by itself, and nobody has to read it twice.
    const tags = files.length > 1 ? await readTags(file) : undefined;
    if (tags?.ok) loose.push({ file, tags: tags.value });
    else gathered.push(alone);
  }
  for (const group of groupByBook(loose)) {
    const madeOf = group.map(({ file }) => file);
    gathered.push({ file: bundleGroup(group), madeOf });
  }
  const placeOf = ({ madeOf }: GatheredFile): number =>
    Math.min(...madeOf.map((file) => files.indexOf(file)));
  return gathered.toSorted((a, b) => placeOf(a) - placeOf(b));
};

/**
 * Files with the same album are one book, also out of several folders, such as one for each disc. Those that name none are one
 * when they lie in one folder or were chosen together. An M4B is a whole book by itself when it names no album.
 */
function groupByBook(files: readonly TaggedFile[]): readonly Group[] {
  const groups = Map.groupBy(files, ({ file, tags }) => {
    const album = tags.album?.trim().toLowerCase() ?? "";
    if (album !== "") return `album ${album}`;
    return tags.type.format === "m4b" ? file : `folder ${file.folder ?? ""}`;
  });
  return [...groups.values()];
}

/** Puts the files of one book in order and makes one file of them. */
function bundleGroup(group: Group): NamedFile {
  const [first] = group;
  if (first === undefined) throw new Error("A book has at least one file.");
  if (group.length === 1) return first.file;
  const files = sortGroup(group).map(({ file }) => file);
  return { name: nameOfAll(files.map(({ name }) => name)), ...bundleFiles(files) };
}

/** By disc and track when every file has its own; else by name, where "2" comes before "10". */
function sortGroup(group: Group): Group {
  const numbers = group.map(({ tags }) => (tags.track ?? NaN) + (tags.disc ?? 1) * 100_000);
  const areTrue = numbers.every(Number.isFinite) && new Set(numbers).size === group.length;
  const numberOf = (tagged: TaggedFile): number => numbers[group.indexOf(tagged)] ?? 0;
  return group.toSorted((a, b) =>
    areTrue ? numberOf(a) - numberOf(b) : byName.compare(a.file.name, b.file.name),
  );
}

/** Returns what the names have in common, without what is left of a number: "Alice 01.mp3", "Alice 02.mp3" → "Alice". */
function nameOfAll(names: readonly string[]): string {
  const [first = "", ...others] = names;
  let length = first.length;
  for (const name of others) {
    while (!name.startsWith(first.slice(0, length))) length -= 1;
  }
  const common = first.slice(0, length).replace(/[\s\d_.,()[\]–-]+$/, "");
  return common === "" ? first : common;
}

/** Makes a bundle of a ZIP. One that cannot be opened stays as it is: `open` says what is wrong with it. */
async function unwrapZip(zip: NamedFile): Promise<NamedFile> {
  const opened = await openZip(zip);
  if (!opened.ok || opened.value.sounds.length === 0) return zip;
  const { sounds, picture } = opened.value;
  const tagged: TaggedFile[] = [];
  for (const file of sounds) {
    const tags = await readTags(file);
    // Refused as a whole: a book without one of its chapters would be found out only when it is heard.
    if (!tags.ok) return zip;
    tagged.push({ file, tags: tags.value });
  }
  const files = sortGroup(tagged).map(({ file }) => file);
  return { name: zip.name, ...bundleFiles(picture === undefined ? files : [...files, picture]) };
}
