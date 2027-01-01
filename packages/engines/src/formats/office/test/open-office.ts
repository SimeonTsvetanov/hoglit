// Opens made-up documents, for the tests of this engine.
import type { Bytes, Publication } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { bodyOf, chapterOf, fileOf } from "@app/engines/books/kit";
import {
  type DocParts,
  type DocxParts,
  makeDoc,
  makeDocx,
  makeOdt,
  type OdtParts,
} from "@app/samples";
import { officeOpener } from "../opener.ts";

/** Opens a document. */
export async function openOffice(bytes: Bytes): Promise<Publication> {
  return valueOf(await officeOpener.open(fileOf(bytes)), "the made-up document");
}

/** Returns an RTF as a file. Its letters are plain ones, as in every RTF. */
export const encodeRtf = (rtf: string): Bytes =>
  Uint8Array.from(rtf, (letter) => letter.charCodeAt(0));

const firstBodyOf = async (bytes: Bytes): Promise<string> =>
  bodyOf(await chapterOf(await openOffice(bytes)));

/** Returns what becomes of a DOCX of one chapter. */
export const bodyOfDocx = (parts: DocxParts): Promise<string> => firstBodyOf(makeDocx(parts));

/** Returns what becomes of an ODT of one chapter. */
export const bodyOfOdt = (parts: OdtParts): Promise<string> => firstBodyOf(makeOdt(parts));

/** Returns what becomes of a DOC of one chapter. */
export const bodyOfDoc = (parts: DocParts): Promise<string> => firstBodyOf(makeDoc(parts));

/** Returns what becomes of an RTF of one chapter. */
export const bodyOfRtf = (text: string): Promise<string> =>
  firstBodyOf(encodeRtf(`${String.raw`{\rtf1\ansi\ansicpg1252 ` + text}}`));
