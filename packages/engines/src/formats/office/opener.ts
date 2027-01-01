// Opens an office document. From here its way can be read from top to bottom: its kind, its blocks, its chapters, the publication. All of
// the text stays in memory: a novel has a megabyte, and nothing in it says where to begin to read.
import {
  type BookFile,
  type BookOpener,
  charactersOf,
  type Publication,
  type Result,
} from "@app/core/contracts";
import {
  failDamaged,
  failTooLarge,
  guessTitles,
  openArchive,
  publishWritten,
} from "@app/engines/books";
import { COMPOUND_MARK } from "./doc/compound-mark.ts";
import { readDoc } from "./doc/read-doc.ts";
import { readDocx } from "./docx/read-docx.ts";
import { fitLanguage } from "./fit-language.ts";
import { RTF_BYTES } from "./limits.ts";
import { readOdt } from "./odt/read-odt.ts";
import { OFFICE_STYLES } from "./office-styles.ts";
import type { OfficeText } from "./office-text.ts";
import { isBlank } from "./paragraphs.ts";
import { readRtf } from "./rtf/read-rtf.ts";

/** Opens DOCX, ODT, RTF and DOC. */
export const officeOpener: BookOpener = { open: openOffice };

async function openOffice(file: BookFile): Promise<Result<Publication>> {
  const read = await readDocument(file);
  if (!read.ok) return read;
  const { text, pictures } = read.value;
  if (isBlank(text.blocks)) return failDamaged("There is no text in it.");
  const blocks = guessTitles(text.blocks);
  const language = fitLanguage(text.language, blocks);
  return {
    ok: true,
    value: publishWritten({ ...text, blocks, language, styles: [OFFICE_STYLES] }, pictures),
  };
}

async function readDocument(file: BookFile): Promise<Result<OfficeText>> {
  const mark = await file.read(0, 2);
  if (!mark.ok) return mark;
  const letters = charactersOf(mark.value);
  if (COMPOUND_MARK.startsWith(letters)) return readDoc(file);
  if (letters !== "PK") {
    if (file.size > RTF_BYTES) return failTooLarge(`The file has ${String(file.size)} bytes.`);
    const bytes = await file.read(0, file.size);
    return bytes.ok ? readRtf(bytes.value, file) : bytes;
  }
  const archive = await openArchive(file);
  if (!archive.ok) return archive;
  const isOdt = archive.value.find("content.xml") !== undefined;
  return isOdt ? readOdt(archive.value) : readDocx(archive.value);
}
