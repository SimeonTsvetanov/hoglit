// Reads an ODT, the format of LibreOffice: a ZIP with the text in one file, its styles in another, and a third about the document.
import type { Result } from "@app/core/contracts";
import {
  type Archive,
  attributeOf,
  decodeText,
  elementsIn,
  failDamaged,
  failWithPassword,
  type MarkupElement,
  MOST_TEXT_BYTES,
  readMarkup,
  textOf,
  type WrittenText,
} from "@app/engines/books";
import { childAt } from "../look-inside.ts";
import { createNoteMarks, type NoteMarks } from "../note-marks.ts";
import { authorsIn, type OfficeText, titleIn } from "../office-text.ts";
import { createZippedPictures } from "../zipped-pictures.ts";
import { createListWriter } from "./odt-lists.ts";
import { type OdtSource, writeOdtBlocks } from "./odt-blocks.ts";
import { readOdtStyles } from "./odt-styles.ts";

/** Reads the document in an opened ZIP. */
export async function readOdt(archive: Archive): Promise<Result<OfficeText>> {
  const files: Record<"list" | "content" | "styles" | "meta", MarkupElement> = {
    list: NOTHING,
    content: NOTHING,
    styles: NOTHING,
    meta: NOTHING,
  };
  for (const name of ["list", "content", "styles", "meta"] as const) {
    const file = await readXml(archive, name === "list" ? "META-INF/manifest.xml" : `${name}.xml`);
    if (!file.ok) return file;
    files[name] = file.value;
    const isLocked = name === "list" && elementsIn(file.value, "encryption-data").length > 0;
    if (isLocked) return failWithPassword("The document has a password.");
  }
  const { content, styles, meta } = files;
  const body = childAt(content, "document-content", "body", "text");
  if (body === undefined) return failDamaged("There is no text in it.");
  const pictures = createZippedPictures(archive);
  const first = (name: string): string | undefined => {
    const [found] = elementsIn(meta, name);
    return found && textOf(found);
  };
  const text: Omit<WrittenText, "styles"> = {
    format: "odt",
    title: titleIn(first("title")),
    authors: authorsIn(first("initial-creator") ?? first("creator")),
    language: first("language") ?? languageIn(styles),
    ...writeText(body, content, styles, (address) => pictures.nameOf(address) !== undefined),
  };
  return { ok: true, value: { text, pictures } };
}

const NOTHING: MarkupElement = { name: "", attributes: "", content: [] };

/** Reads a file of the ZIP. A document without styles or facts has none of them. */
async function readXml(archive: Archive, path: string): Promise<Result<MarkupElement>> {
  if (archive.find(path) === undefined) return { ok: true, value: NOTHING };
  const bytes = await archive.read(path, MOST_TEXT_BYTES);
  return bytes.ok ? { ok: true, value: readMarkup(decodeText(bytes.value)) } : bytes;
}

function writeText(
  body: MarkupElement,
  content: MarkupElement,
  styles: MarkupElement,
  isShown: (address: string) => boolean,
): Pick<WrittenText, "blocks" | "notes"> {
  const holders = [
    childAt(styles, "document-styles", "styles"),
    childAt(content, "document-content", "automatic-styles"),
  ];
  const all = readOdtStyles(holders.filter((holder) => holder !== undefined));
  const elements = new Map<string, MarkupElement>();
  const source: OdtSource = {
    styles: all,
    writeLists: createListWriter(all),
    styleOf: (name) => all.styleOf("text", name),
    isShown,
    keepNote: (note) => {
      const id = String(elements.size);
      elements.set(id, note);
      return id;
    },
    notes: createNoteMarks((id): ReturnType<Parameters<typeof createNoteMarks>[0]> => {
      const note = elements.get(id);
      const inside = note && childAt(note, "note-body");
      return inside && writeOdtBlocks(inside, source);
    }),
  };
  const notes: NoteMarks = source.notes;
  return { blocks: writeOdtBlocks(body, source), notes: notes.notes };
}

/** The language in which the program checks the spelling. */
function languageIn(styles: MarkupElement): string | undefined {
  for (const style of elementsIn(styles, "default-style")) {
    const letters = childAt(style, "text-properties");
    const language = letters && attributeOf(letters, "language");
    if (language !== undefined && language !== "none") return language;
  }
  return undefined;
}
