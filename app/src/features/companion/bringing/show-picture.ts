// Shows a picture whose bytes are in memory and nowhere else yet, as those of a book on its way.
import type { Picture } from "@app/core/contracts";
import { type RefCallback, useCallback } from "react";

/** Returns the ref for an `image` of a drawing. The address of the picture ends together with the element. */
export function useShowPicture(picture: Picture): RefCallback<SVGImageElement> {
  return useCallback(
    (image: SVGImageElement | null) => {
      if (image === null) return undefined;
      const address = URL.createObjectURL(new Blob([picture.bytes], { type: picture.mediaType }));
      image.setAttribute("href", address);
      return () => {
        URL.revokeObjectURL(address);
      };
    },
    [picture],
  );
}
