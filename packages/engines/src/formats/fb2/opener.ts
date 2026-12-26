// Opens an FB2: one XML file with a description, the text in bodies and sections, and the pictures at its end. From here the way of a
// book can be read from top to bottom: its text, its sections, its chapters, its description, the publication.
import type { BookFile, BookOpener, Publication, Result } from "@app/core/contracts";
import {
  createPublication,
  decodeText,
  failDamaged,
  failTooLarge,
  readMarkup,
} from "@app/engines/books";
import { createChapters } from "./chapters.ts";
import { cutChapters } from "./cut-chapters.ts";
import { describeFb2 } from "./describe-fb2.ts";
import { findBodies } from "./find-sections.ts";
import { FB2_LIMITS } from "./limits.ts";
import { listContents, mapIds } from "./list-contents.ts";
import { openText } from "./open-text.ts";
import { COVER, createPictures } from "./pictures.ts";

/** Opens FB2, and FB2 in a ZIP. */
export const fb2Opener: BookOpener = { open: openFb2 };

async function openFb2(given: BookFile): Promise<Result<Publication>> {
  const text = await openText(given);
  if (!text.ok) return text;
  const { file, bytes, characters, encoding } = text.value;
  const bodies = findBodies(characters);
  const chapters = cutChapters(bodies, characters);
  if (chapters.length === 0) return failDamaged("It has no body with a text.");
  if (chapters.length > FB2_LIMITS.chapterCount) return failTooLarge("It has too many chapters.");
  const said = describeFb2(readMarkup(decodeText(bytes.subarray(0, bodies[0]?.from), encoding)));
  const pictures = createPictures({ file, from: bytes.length, encoding, cover: said.cover });
  const parts = createChapters({
    file,
    encoding,
    said,
    pictures,
    chapters,
    contents: listContents(bodies, text.value),
    ids: mapIds(chapters, text.value),
  });
  const { title, authors, language, series } = said;
  const cover = said.cover === undefined ? undefined : COVER;
  const description = { format: "fb2", title, authors, language, series, cover };
  return {
    ok: true,
    value: createPublication(description, { ...parts, loadPicture: pictures.load }),
  };
}
