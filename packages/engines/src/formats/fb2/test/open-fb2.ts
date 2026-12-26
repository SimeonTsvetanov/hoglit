// Opens small made-up books, for the tests of this engine.
import type { Publication } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { fileOf } from "@app/engines/books/kit";
import { type Fb2Parts, makeFb2 } from "@app/samples";
import { fb2Opener } from "../opener.ts";

/** Opens a text as a file in UTF-8. */
export async function openFb2(text: string): Promise<Publication> {
  return valueOf(await fb2Opener.open(fileOf(new TextEncoder().encode(text))), "the made-up book");
}

/** Opens a book with these parts. */
export function openParts(parts: Fb2Parts): Promise<Publication> {
  return openFb2(makeFb2(parts));
}
