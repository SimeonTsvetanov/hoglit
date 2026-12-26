// The pictures of a DOCX or an ODT: files in the ZIP that the document is.
import type { Picture, Result } from "@app/core/contracts";
import {
  type Archive,
  failDamaged,
  findPictureType,
  type WrittenPictures,
} from "@app/engines/books";

/** What a page can show. The drawings of Windows (EMF, WMF), which old documents hold, are not among them. */
const SHOWN = /\.(?:png|jpe?g|jfif|gif|webp|bmp|svg|avif)$/i;

/** Makes the pictures of a document. The address of one is its path in the ZIP. */
export function createZippedPictures(archive: Archive): WrittenPictures {
  return {
    nameOf: (address) => {
      const path = archive.find(address);
      return path === undefined || !SHOWN.test(path)
        ? undefined
        : `p${String(archive.paths.indexOf(path))}`;
    },
    load: async (name): Promise<Result<Picture>> => {
      const path = archive.paths[Number(/^p(\d+)$/.exec(name)?.[1])];
      if (path === undefined) throw new Error(`No picture has the name "${name}".`);
      const bytes = await archive.read(path);
      if (!bytes.ok) return bytes;
      const mediaType = findPictureType(bytes.value);
      if (mediaType === undefined) return failDamaged(`${path} is no picture.`);
      return { ok: true, value: { bytes: bytes.value, mediaType } };
    },
  };
}
