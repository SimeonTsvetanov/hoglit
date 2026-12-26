// The pictures that a page carries in itself, as `data:` addresses. All others lie beside it or on the web, where nothing is fetched from.
import type { Picture, Result } from "@app/core/contracts";
import { failDamaged, findPictureType } from "@app/engines/books";

/** The pictures of one page. */
export interface OwnPictures {
  /** Returns the name of the picture in an address, the same for the same one, or `undefined` for any other address. */
  readonly nameOf: (address: string) => string | undefined;
  /** Makes the bytes of a picture anew each time. A name that was not given out rejects. */
  readonly load: (name: string) => Promise<Result<Picture>>;
}

const ADDRESS = /^data:(image\/[\w.+-]+)((?:;[\w=.+-]+)*),([^]*)$/i;

/** Makes the pictures of a page. */
export function createOwnPictures(): OwnPictures {
  const names = new Map<string, string>();
  const addresses = new Map<string, string>();
  return {
    nameOf: (address) => {
      if (!/^data:image\//i.test(address)) return undefined;
      const name = names.get(address) ?? `p${String(names.size)}`;
      names.set(address, name);
      addresses.set(name, address);
      return name;
    },
    load: (name) => {
      const address = addresses.get(name);
      if (address === undefined) {
        return Promise.reject(new Error(`No picture has the name "${name}".`));
      }
      return Promise.resolve(readAddress(address) ?? failDamaged(`The picture ${name} is none.`));
    },
  };
}

function readAddress(address: string): Result<Picture> | undefined {
  const [, type = "", parameters = "", written = ""] = ADDRESS.exec(address) ?? [];
  try {
    const plain = decodeURIComponent(written);
    const isBase64 = /;base64$/i.test(parameters);
    const bytes = isBase64
      ? Uint8Array.from(atob(plain), (character) => character.charCodeAt(0))
      : new TextEncoder().encode(plain);
    if (bytes.length === 0) return undefined;
    const mediaType = findPictureType(bytes) ?? type.toLowerCase();
    return { ok: true, value: { bytes, mediaType } };
  } catch {
    return undefined; // because both throw for what is written wrong
  }
}
