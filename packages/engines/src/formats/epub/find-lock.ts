// Whether a shop has locked a book (DRM). Then its chapters are noise, and only the program of the shop has the key.
import { attributeOf, elementsIn, type MarkupElement } from "./markup/markup.ts";

/**
 * The two ways to scramble the fonts of a book so that nobody copies them out of it. Its text stays open, and most books of
 * large publishers have it: it is no lock.
 */
const FONT_SCRAMBLING: ReadonlySet<string> = new Set([
  "http://www.idpf.org/2008/embedding",
  "http://ns.adobe.com/pdf/enc#RC",
]);

/**
 * Finds a lock in `META-INF/encryption.xml`, which has to name every encrypted file of a book with the way it was done.
 *
 * @remarks
 * The file with the rights, `rights.xml` or `license.lcpl`, is not asked: each shop calls it otherwise, some books keep one
 * although nothing is locked any more, and a chapter that is encrypted cannot be read without one either.
 *
 * @returns What is locked and how, for the cause of the failure; `undefined` for an open book.
 */
export function findLock(encryption: MarkupElement): string | undefined {
  for (const data of elementsIn(encryption, "EncryptedData")) {
    const method = childOf(data, "EncryptionMethod");
    const way = method && attributeOf(method, "Algorithm");
    if (way !== undefined && FONT_SCRAMBLING.has(way)) continue;
    const reference = childOf(childOf(data, "CipherData"), "CipherReference");
    const file = reference && attributeOf(reference, "URI");
    return `${file ?? "A file"} is encrypted with ${way ?? "an unnamed method"}.`;
  }
  return undefined;
}

/**
 * Returns the first element of this name directly inside another one. Not deeper: a key in there names a way of its own,
 * and in a hostile file with a hundred of them inside each other every search would go through all the rest again.
 */
function childOf(element: MarkupElement | undefined, name: string): MarkupElement | undefined {
  return element?.content.find((inside) => typeof inside !== "string" && inside.name === name) as
    MarkupElement | undefined;
}
