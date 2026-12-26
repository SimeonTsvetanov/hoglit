// Which files of the archive are pages, in which order, and where a chapter begins: nothing in it says so but the names.

/** What only a program looks at: the small pictures of a Mac, and everything whose name begins with a point. */
const HIDDEN = /(?:^|\/)(?:__MACOSX\/|\.)/;
const PAGE = /\.(?:avif|gif|jpe?g|png|webp)$/i;

/** One language for everybody, so that a comic has the same pages in the same order on every device. */
const NUMBERS = new Intl.Collator("en", { numeric: true });

/** Returns the pages in the order in which they are read: "page 2" before "page 10", and what lies in a folder before its folders. */
export function listPages(paths: readonly string[]): readonly string[] {
  return paths.filter((path) => PAGE.test(path) && !HIDDEN.test(path)).toSorted(comparePaths);
}

function comparePaths(one: string, other: string): number {
  const [foldersOfOne, foldersOfOther] = [foldersOf(one), foldersOf(other)];
  const shared = Math.min(foldersOfOne.length, foldersOfOther.length);
  for (let depth = 0; depth < shared; depth += 1) {
    const order = NUMBERS.compare(foldersOfOne[depth] ?? "", foldersOfOther[depth] ?? "");
    if (order !== 0) return order;
  }
  return foldersOfOne.length - foldersOfOther.length || NUMBERS.compare(one, other);
}

const foldersOf = (path: string): readonly string[] => path.split("/").slice(0, -1);

/** A chapter of a comic: its name, and the number of its first page. */
export interface ComicChapter {
  readonly title: string;
  readonly page: number;
}

/** Returns the folders as chapters. One folder around all pages is none. */
export function listFolders(pages: readonly string[]): readonly ComicChapter[] {
  const folders = pages.map((path) => foldersOf(path).join("/"));
  const starts = folders.flatMap((folder, page) => {
    if (folder === folders[page - 1]) return [];
    return [{ title: folder.split("/").at(-1) ?? "", page }];
  });
  return starts.length > 1 ? starts.filter(({ title }) => title !== "") : [];
}
