// The covers of a backup. The file comes from outside, so its pictures are looked at like those of a new book.
import type { BookFile, Result } from "@app/core/contracts";
import { checkCover } from "../../shell/import/index.ts";

/** No cover weighs as much: a page of a comic may not either. A larger one is not even read. */
const MOST_COVER_BYTES = 60 * 1024 * 1024;

/** The files of a backup, by their fingerprints. */
type Files = ReadonlyMap<string, BookFile>;

/**
 * Leaves out the files that a record names as its cover and that the shelf could not show. Their books come without a cover then.
 *
 * @param editions - As they stand in the backup. They can be older or newer than the app, or damaged.
 */
export async function withSoundCovers(
  files: Files,
  editions: readonly unknown[],
): Promise<Result<Files>> {
  const sound = new Map(files);
  for (const name of new Set(editions.flatMap(coverOf))) {
    const file = files.get(name);
    if (file === undefined) continue;
    const isSound = await isCover(file);
    if (!isSound.ok) return isSound;
    if (!isSound.value) sound.delete(name);
  }
  return { ok: true, value: sound };
}

async function isCover(file: BookFile): Promise<Result<boolean>> {
  if (file.size > MOST_COVER_BYTES) return { ok: true, value: false };
  const bytes = await file.read(0, file.size);
  if (!bytes.ok) return bytes;
  return { ok: true, value: checkCover({ bytes: bytes.value, mediaType: "" }) !== undefined };
}

function coverOf(edition: unknown): readonly string[] {
  const cover = fieldOf(edition, "cover");
  const fingerprint = fieldOf(cover, "fingerprint");
  return typeof fingerprint === "string" ? [fingerprint] : [];
}

const fieldOf = (record: unknown, name: string): unknown =>
  typeof record === "object" && record !== null
    ? new Map<string, unknown>(Object.entries(record)).get(name)
    : undefined;
