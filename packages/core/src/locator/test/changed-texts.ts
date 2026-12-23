// Changes the text of a chapter as a new version of an engine or of a book might, for the tests that look for a place in it.

/** A word, and where it begins. */
export interface WordAt {
  readonly offset: number;
  readonly word: string;
}

/** Lists every word that has a letter. The stars of a dividing line are left out, because one looks like the other. */
export function wordsOf(text: string): readonly WordAt[] {
  return [...text.matchAll(/\S*\p{L}\S*/gu)].map(({ index, 0: word }) => ({ offset: index, word }));
}

/** Puts other words in the place of some, by their number in the list of `wordsOf`, and lists the words as they stand then. */
export function replaceWords(
  text: string,
  newWords: ReadonlyMap<number, string>,
): { readonly text: string; readonly words: readonly WordAt[] } {
  const words: WordAt[] = [];
  let newText = "";
  let end = 0;
  for (const [number, old] of wordsOf(text).entries()) {
    newText += text.slice(end, old.offset);
    const word = newWords.get(number) ?? old.word;
    words.push({ offset: newText.length, word });
    newText += word;
    end = old.offset + old.word.length;
  }
  return { text: newText + text.slice(end), words };
}

/** Puts a soft hyphen in front of a letter, after a gap of so many characters from the list, which begins again at its end. */
export function hyphenate(text: string, gaps: readonly number[]): string {
  let next = 0;
  let hyphens = 0;
  return text.replace(/\p{L}/gu, (letter, offset: number) => {
    if (offset < next) return letter;
    next = offset + (gaps[hyphens % gaps.length] ?? 1);
    hyphens += 1;
    return `\u00ad${letter}`;
  });
}
