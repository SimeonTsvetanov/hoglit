// Reads a DOC, the document of Word from 1997 to 2007. From here its way can be read from top to bottom: the box, the beginning, the
// letters, what is said of them, and the blocks. Nothing of it is taken from another program: Microsoft has described all of it.
import type { BookFile, Result } from "@app/core/contracts";
import { failDamaged, failTooLarge, failWithPassword } from "@app/engines/books";
import { failOldOffice } from "../failures.ts";
import { languageOf } from "../languages.ts";
import { authorsIn, type OfficeText, titleIn } from "../office-text.ts";
import { type CompoundFile, openCompound } from "./compound-file.ts";
import { readDocLetters } from "./doc-letters.ts";
import { readDocLists } from "./doc-lists.ts";
import { applyToLetters, PLAIN_LETTERS } from "./doc-looks.ts";
import { type DocMap, readDocMap } from "./doc-map.ts";
import { createDocPictures, findLinePictures, TEXT_STREAM } from "./doc-pictures.ts";
import { readDocPlaces } from "./doc-places.ts";
import { readLetterRuns, readParagraphRuns } from "./doc-runs.ts";
import { readDocStyles } from "./doc-styles.ts";
import { readSummary, SUMMARY } from "./doc-summary.ts";
import { DocWriter } from "./write-doc.ts";

/** The stream with the text holds its floating pictures as well. */
const MOST_BYTES = 64 * 1024 * 1024;
/** What a new document with a password is wrapped in. */
const LOCKED_NEW = "EncryptedPackage";

/** Reads the document in an old file of Office, or says that it is another thing than a document of Word. */
export async function readDoc(file: BookFile): Promise<Result<OfficeText>> {
  const opened = await openCompound(file);
  if (!opened.ok) return opened;
  const box = opened.value;
  if (box.sizeOf(LOCKED_NEW) !== undefined) return failWithPassword("It is wrapped.");
  const size = box.sizeOf(TEXT_STREAM);
  if (size === undefined) return failOldOffice("It holds no document of Word.");
  if (size > MOST_BYTES) return failTooLarge(`Its text has ${String(size)} bytes.`);
  const main = await box.read(TEXT_STREAM);
  if (!main.ok) return main;
  const map = readDocMap(main.value);
  if (!map.isKnown) return failOldOffice("It is older than Word 97.");
  if (map.isLocked) return failWithPassword("Its beginning says so.");
  const tables = await box.read(map.tables);
  return tables.ok ? readText(box, main.value, tables.value, map) : tables;
}

async function readText(
  box: CompoundFile,
  main: Uint8Array<ArrayBuffer>,
  tables: Uint8Array<ArrayBuffer>,
  map: DocMap,
): Promise<Result<OfficeText>> {
  const letters = readDocLetters(main, tables, map.region("pieces"));
  if (letters.text === "") return failDamaged("None of its letters is where it says.");
  const letterRuns = readLetterRuns(main, tables, map.region("letterLooks"));
  const pictureAt = letterRuns.flatMap(
    ({ settings }) => applyToLetters(PLAIN_LETTERS, settings).picture ?? [],
  );
  const linePictures = await findLinePictures(box, pictureAt);
  if (!linePictures.ok) return linePictures;
  const pictures = createDocPictures(box);
  const writer = new DocWriter({
    letters,
    letterRuns,
    paragraphRuns: readParagraphRuns(main, tables, map.region("paragraphLooks")),
    styleOf: readDocStyles(tables, map.region("styles")),
    lists: readDocLists(tables, map),
    places: readDocPlaces(main, tables, map),
    linePictures: linePictures.value,
    pictures,
  });
  const blocks = writer.write(map.textAt("main"));
  const summary = box.sizeOf(SUMMARY) === undefined ? undefined : await box.read(SUMMARY);
  // A damaged note about the document keeps none closed.
  const said = summary?.ok ? readSummary(summary.value) : { title: "", authors: "" };
  const text = {
    format: "doc",
    title: titleIn(said.title),
    authors: authorsIn(said.authors),
    language: languageOf(writer.language),
    blocks,
    notes: writer.notes,
  };
  return { ok: true, value: { text, pictures } };
}
