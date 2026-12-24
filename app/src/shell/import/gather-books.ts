// Which of the given files are one book. Texts are always one each; an audiobook often comes as a file for each chapter.
import type { ModuleContext, NamedFile, SoundOpener } from "@app/core/contracts";
import type { GivenFile } from "@app/platform/files";

/** Files that one engine for recordings knows. */
interface Sounds {
  readonly opener: SoundOpener;
  readonly files: readonly NamedFile[];
}

/** One book among the given files. */
export interface GatheredBook {
  readonly file: GivenFile;
  /** Of how many given files it is made. */
  readonly fileCount: number;
}

/**
 * Returns one file for each book, at the place of its first file. A file that no engine for recordings knows, or that cannot be
 * read, is returned as it is: whoever opens it next says why.
 */
export async function gatherBooks(
  context: ModuleContext,
  files: readonly GivenFile[],
): Promise<readonly GatheredBook[]> {
  const alone = (file: GivenFile): GatheredBook => ({ file, fileCount: 1 });
  const found = await findSounds(context, files);
  if (found === undefined) return files.map(alone);
  const books = await found.opener.gather(found.files);
  // Behind the first file of each book stands the book itself, and nothing behind the others.
  const bookOf = new Map(
    books.map(({ file, madeOf }) => [firstOf(files, madeOf), { file, fileCount: madeOf.length }]),
  );
  return files.flatMap((file) => {
    if (!found.files.includes(file)) return [alone(file)];
    const book = bookOf.get(file);
    return book === undefined ? [] : [book];
  });
}

/** Asks which files are sounds, one after another: each question reads only the beginning of a file. */
async function findSounds(
  { openerOf }: ModuleContext,
  files: readonly GivenFile[],
): Promise<Sounds | undefined> {
  const sounds: GivenFile[] = [];
  let opener: SoundOpener | undefined;
  for (const file of files) {
    if (file.size === 0) continue;
    // Also when it throws: a file that ends the import does so in its turn, after those before it were added.
    const found = await openerOf(file).catch(() => undefined);
    if (!found?.ok || found.value.medium !== "audio") continue;
    opener = found.value;
    sounds.push(file);
  }
  return opener && { opener, files: sounds };
}

function firstOf(files: readonly GivenFile[], some: readonly NamedFile[]): NamedFile | undefined {
  return files.find((file) => some.includes(file));
}
