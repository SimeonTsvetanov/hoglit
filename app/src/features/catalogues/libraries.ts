// The two libraries: where a book has its page, and where its files are.
import type { Result } from "@app/core/contracts";
import type { NetPort } from "@app/platform/net";
import type { FreeBook } from "./free-book.ts";

/** One file of a book. */
export interface RemoteFile {
  readonly address: string;
  /** With its ending. */
  readonly name: string;
  /** In bytes, where the library says it before. */
  readonly size?: number | undefined;
}

const GUTENBERG = "https://www.gutenberg.org/ebooks";
const ARCHIVE = "https://archive.org";

/** What the reader reads of it. */
export const libraryOf = ({ medium }: Pick<FreeBook, "medium">): string =>
  medium === "text" ? "Project Gutenberg" : "LibriVox";

/** The page of a book in its library, for people. */
export const pageOf = ({ id, medium }: Pick<FreeBook, "id" | "medium">): string =>
  medium === "text" ? `${GUTENBERG}/${id}` : `${ARCHIVE}/details/${id}`;

/**
 * Whether the app can bring the book by itself. Project Gutenberg lets no page of another site read its files, and asks that nobody
 * stands between it and its readers, so in a browser the reader takes the book there (docs/DECISIONS.md, 2026-12-30).
 */
export const canBring = (
  { medium }: Pick<FreeBook, "medium">,
  { bringsFromAnywhere }: Pick<NetPort, "bringsFromAnywhere">,
): boolean => medium === "audio" || bringsFromAnywhere;

/** Asks a library for the files of a book. Of a text we know the file without asking. */
export async function findFiles(
  { id, medium, title }: FreeBook,
  net: Pick<NetPort, "look" | "bringsFromAnywhere">,
): Promise<Result<readonly RemoteFile[]>> {
  if (medium === "text") {
    // A name of a file has no such signs on any system.
    const name = title.replaceAll(/[\s\\/:*?"<>|]+/g, " ").trim();
    return {
      ok: true,
      value: [{ address: `${GUTENBERG}/${id}.epub3.images`, name: `${name}.epub` }],
    };
  }
  const answer = await net.look(`${ARCHIVE}/metadata/${id}`);
  if (!answer.ok) return answer;
  // The usual address lets no page of another site read what it leads to. The second one is made for such pages.
  const door = net.bringsFromAnywhere ? "download" : "cors";
  const files = answer.value.status === 200 ? chooseSounds(answer.value.body) : [];
  if (files.length === 0) return { ok: false, error: { code: "SERVER_BUSY" } };
  return {
    ok: true,
    value: files.map(({ name, size }) => ({
      name,
      size,
      address: `${ARCHIVE}/${door}/${id}/${encodeURIComponent(name)}`,
    })),
  };
}

/** What archive.org says of a file, as far as it is used here. */
interface ArchiveFile {
  readonly name: string;
  readonly format: string;
  readonly size: number;
}

/** One file with all chapters where there is one, else the chapters. Of several sizes it is the one for speech. */
function chooseSounds(body: unknown): readonly ArchiveFile[] {
  const files = readFiles(body);
  const whole = files.filter(({ name }) => /\.m4b$/i.test(name));
  if (whole.length === 1) return whole;
  return files.filter(({ format }) => format === "64Kbps MP3");
}

function readFiles(body: unknown): readonly ArchiveFile[] {
  const files = typeof body === "object" && body !== null && "files" in body ? body.files : [];
  if (!Array.isArray(files)) return [];
  return files.flatMap((file: Partial<Record<"name" | "format" | "size", unknown>> | null) => {
    const { name, format, size } = file ?? {};
    if (typeof name !== "string" || typeof format !== "string") return [];
    return [{ name, format, size: Number(size) || 0 }];
  });
}
