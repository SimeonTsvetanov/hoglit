// How the files of a DOCX name one another: each has a list beside it, "word/_rels/document.xml.rels" for "word/document.xml".
import type { Result } from "@app/core/contracts";
import {
  type Archive,
  attributeOf,
  decodeText,
  elementsIn,
  type MarkupElement,
  MOST_TEXT_BYTES,
  readMarkup,
  resolvePath,
} from "@app/engines/books";

/** What one file says of the others. */
export interface Relations {
  /** The path of the file with this id. */
  readonly byId: ReadonlyMap<string, string>;
  /** The path of the first file of a kind, such as "styles". */
  readonly byKind: ReadonlyMap<string, string>;
}

/** Reads the list of a file. The document itself is named by the list of "". */
export async function readRelations(archive: Archive, path: string): Promise<Result<Relations>> {
  const at = path.lastIndexOf("/") + 1;
  const list = `${path.slice(0, at)}_rels/${path.slice(at)}.rels`;
  const read = await readXml(archive, list);
  if (!read.ok) return read;
  const byId = new Map<string, string>();
  const byKind = new Map<string, string>();
  for (const relation of read.value === undefined ? [] : elementsIn(read.value, "Relationship")) {
    const target = attributeOf(relation, "Target") ?? "";
    if (attributeOf(relation, "TargetMode")?.toLowerCase() === "external") continue;
    const resolved = resolvePath(path, target);
    if (resolved === undefined) continue;
    const kind = (attributeOf(relation, "Type") ?? "").split("/").at(-1) ?? "";
    byId.set(attributeOf(relation, "Id") ?? "", resolved);
    if (!byKind.has(kind)) byKind.set(kind, resolved);
  }
  return { ok: true, value: { byId, byKind } };
}

/** Reads a file of the ZIP into a tree, or answers with `undefined` when it has none there. */
export async function readXml(
  archive: Archive,
  path: string | undefined,
): Promise<Result<MarkupElement | undefined>> {
  if (path === undefined || archive.find(path) === undefined) return { ok: true, value: undefined };
  const bytes = await archive.read(path, MOST_TEXT_BYTES);
  if (!bytes.ok) return bytes;
  return { ok: true, value: readMarkup(decodeText(bytes.value)) };
}
