// The names of the links in a chapter. A name says itself where it leads, so an open book remembers none, and the same chapter
// has the same names each time.

/** Where a link leads: a chapter, and an element in it by its id, which is empty for the beginning. */
export interface LinkGoal {
  readonly chapter: number;
  readonly id: string;
}

const NAME = /^(\d{1,6})(?:-([\da-z]+(?:_[\da-z]+)*))?$/;
/** The base in which the characters of an id are written: with every letter and digit there is. */
const BASE = 36;

/** Returns the name of a link: "3-1m_2x" for an id of two characters in chapter 3. An id may hold any character, a name only a few. */
export function nameLink({ chapter, id }: LinkGoal): string {
  const characters = Array.from(id, (character) => (character.codePointAt(0) ?? 0).toString(BASE));
  return [String(chapter), ...(characters.length > 0 ? [characters.join("_")] : [])].join("-");
}

/**
 * Returns where the link of this name leads, or `undefined` when {@link nameLink} makes no such name. One that it could make is
 * taken although no chapter has it: a name alone says where it leads.
 */
export function readLinkName(name: string): LinkGoal | undefined {
  const [, chapter, characters = ""] = NAME.exec(name) ?? [];
  if (chapter === undefined) return undefined;
  const codes = characters.split("_").filter((character) => character !== "");
  const id = codes.map((character) => decodeCharacter(character)).join("");
  const goal = { chapter: Number(chapter), id };
  // Because "007" and a number that is no character can be read, but are written by nobody.
  return nameLink(goal) === name ? goal : undefined;
}

function decodeCharacter(character: string): string {
  const code = Number.parseInt(character, BASE);
  return code > 0x10ffff ? "" : String.fromCodePoint(code);
}
