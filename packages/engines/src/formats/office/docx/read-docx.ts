// Reads a DOCX. From here its way can be read from top to bottom: the document, the files that it names, its blocks and its notes.
import type { Result } from "@app/core/contracts";
import {
  type Archive,
  attributeOf,
  elementsIn,
  failDamaged,
  type MarkupElement,
  textOf,
  type WrittenText,
} from "@app/engines/books";
import { childAt, childrenOf } from "../look-inside.ts";
import { createNoteMarks, type NoteMarks } from "../note-marks.ts";
import { authorsIn, type OfficeText, titleIn } from "../office-text.ts";
import { createZippedPictures } from "../zipped-pictures.ts";
import { type BlockSource, writeBlocks } from "./docx-blocks.ts";
import { createCounter } from "./docx-numbering.ts";
import { readRelations, type Relations, readXml } from "./docx-relations.ts";
import { createRunReader } from "./docx-runs.ts";
import { readDocxStyles } from "./docx-styles.ts";

/** Where the document stands when nothing names it. */
const USUAL_PATH = "word/document.xml";

/** Reads the document in an opened ZIP. */
export async function readDocx(archive: Archive): Promise<Result<OfficeText>> {
  const outer = await readRelations(archive, "");
  if (!outer.ok) return outer;
  const path = outer.value.byKind.get("officeDocument") ?? USUAL_PATH;
  const relations = await readRelations(archive, path);
  if (!relations.ok) return relations;
  const files = await readFiles(archive, {
    document: path,
    core: outer.value.byKind.get("core-properties") ?? "docProps/core.xml",
    styles: relations.value.byKind.get("styles"),
    numbering: relations.value.byKind.get("numbering"),
    footnotes: relations.value.byKind.get("footnotes"),
    endnotes: relations.value.byKind.get("endnotes"),
  });
  if (!files.ok) return files;
  const { document, core, styles } = files.value;
  const body = document && childAt(document, "document", "body");
  if (body === undefined) return failDamaged("There is no text in it.");
  const pictures = await readPictures(archive, path, relations.value);
  if (!pictures.ok) return pictures;
  const text: Omit<WrittenText, "styles"> = {
    format: "docx",
    title: titleIn(core && textOfFirst(core, "title")),
    authors: authorsIn(core && textOfFirst(core, "creator")),
    language: styles && languageIn(styles),
    ...writeText(body, files.value, pictures.value),
  };
  return { ok: true, value: { text, pictures: createZippedPictures(archive) } };
}

type FileName = "document" | "core" | "styles" | "numbering" | "footnotes" | "endnotes";
type Files = Readonly<Record<FileName, MarkupElement | undefined>>;

async function readFiles(
  archive: Archive,
  paths: Readonly<Record<FileName, string | undefined>>,
): Promise<Result<Files>> {
  const read: Partial<Record<FileName, MarkupElement | undefined>> = {};
  for (const name of [
    "document",
    "core",
    "styles",
    "numbering",
    "footnotes",
    "endnotes",
  ] as const) {
    const file = await readXml(archive, paths[name]);
    if (!file.ok) return file;
    read[name] = file.value;
  }
  return { ok: true, value: { ...EMPTY, ...read } };
}

const EMPTY: Files = {
  document: undefined,
  core: undefined,
  styles: undefined,
  numbering: undefined,
  footnotes: undefined,
  endnotes: undefined,
};

/** The pictures of the text and of the notes: each file has ids of its own. */
interface PictureIds {
  readonly document: Relations["byId"];
  readonly footnotes: Relations["byId"];
  readonly endnotes: Relations["byId"];
}

async function readPictures(
  archive: Archive,
  path: string,
  { byId, byKind }: Relations,
): Promise<Result<PictureIds>> {
  const idsOf = async (kind: string): Promise<Result<Relations["byId"]>> => {
    const file = byKind.get(kind);
    if (file === undefined || file === path) return { ok: true, value: new Map() };
    const relations = await readRelations(archive, file);
    return relations.ok ? { ok: true, value: relations.value.byId } : relations;
  };
  const footnotes = await idsOf("footnotes");
  if (!footnotes.ok) return footnotes;
  const endnotes = await idsOf("endnotes");
  if (!endnotes.ok) return endnotes;
  return {
    ok: true,
    value: { document: byId, footnotes: footnotes.value, endnotes: endnotes.value },
  };
}

function writeText(
  body: MarkupElement,
  files: Files,
  pictures: PictureIds,
): Pick<WrittenText, "blocks" | "notes"> {
  const styleOf = readDocxStyles(files.styles);
  const count = createCounter(files.numbering);
  const sourceOf = (ids: Relations["byId"], notes: NoteMarks): BlockSource => ({
    styleOf,
    count,
    readRuns: createRunReader({ styleOf, notes, pictureOf: (id) => ids.get(id) }),
  });
  const noteAt = new Map([
    ...listNotes(files.footnotes, "footnote", pictures.footnotes),
    ...listNotes(files.endnotes, "endnote", pictures.endnotes),
  ]);
  const notes: NoteMarks = createNoteMarks((id) => {
    const note = noteAt.get(id);
    return note && writeBlocks(note.element, sourceOf(note.ids, notes));
  });
  return { blocks: writeBlocks(body, sourceOf(pictures.document, notes)), notes: notes.notes };
}

function listNotes(
  file: MarkupElement | undefined,
  name: "footnote" | "endnote",
  ids: Relations["byId"],
): readonly (readonly [
  string,
  { readonly element: MarkupElement; readonly ids: Relations["byId"] },
])[] {
  const root = file && childAt(file, `${name}s`);
  return (root === undefined ? [] : childrenOf(root, name)).map((element) => [
    `${name}Reference ${attributeOf(element, "id") ?? ""}`,
    { element, ids },
  ]);
}

const textOfFirst = (file: MarkupElement, name: string): string | undefined => {
  const [found] = elementsIn(file, name);
  return found && textOf(found);
};

/** The language in which Word checks the spelling, unless somebody has said another one. */
function languageIn(styles: MarkupElement): string | undefined {
  const [defaults] = elementsIn(styles, "docDefaults");
  const [language] = defaults === undefined ? [] : elementsIn(defaults, "lang");
  return language && attributeOf(language, "val");
}
