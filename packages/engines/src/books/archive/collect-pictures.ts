// The pictures in a book that holds files, each under a name that says nothing of the archive.
import type { Bytes, Picture, Result } from "@app/core/contracts";
import type { Archive } from "./open-archive.ts";

/** The form that a stored edition takes for the type of its cover. */
const PICTURE_TYPE = /^image\/[\w.+-]+$/;

/** The pictures of a book that holds files. */
export interface FilePictures {
  /** Returns the name for the picture at a path in the archive, or `undefined` when none is there. */
  readonly nameOf: (path: string) => string | undefined;
  /** Unpacks a picture anew each time. A name that {@link FilePictures.nameOf} did not give rejects. */
  readonly load: (name: string) => Promise<Result<Picture>>;
}

/** Collects the pictures of a book out of the files that it holds, each with its media type. */
export function collectPictures(
  archive: Archive,
  files: readonly { readonly path: string; readonly mediaType: string }[],
): FilePictures {
  const pictures = files.filter(({ mediaType }) => PICTURE_TYPE.test(mediaType));
  // The number, and not the path: a path may hold characters that a chapter would have to write in another way.
  const names = new Map(pictures.map(({ path }, index) => [path, `p${String(index)}`]));
  const byName = new Map(pictures.map((picture) => [names.get(picture.path), picture]));
  return {
    nameOf: (path) => names.get(path),
    load: async (name) => {
      const picture = byName.get(name);
      if (picture === undefined) throw new Error(`The book gave no picture the name "${name}".`);
      const bytes: Result<Bytes> = await archive.read(picture.path);
      if (!bytes.ok) return bytes;
      return { ok: true, value: { bytes: bytes.value, mediaType: picture.mediaType } };
    },
  };
}
