// The cover in the bar. It says nothing that the title beside it does not say.
import { type ReactNode, useEffect, useRef, useState } from "react";

/** Shows the picture, or a plain cover with its spine when there is none that the browser can draw. */
export function TinyCover({ cover }: { readonly cover: Blob | undefined }): ReactNode {
  const box = useRef<HTMLSpanElement>(null);
  const [unusable, setUnusable] = useState<Blob>();
  const picture = cover === unusable ? undefined : cover;
  useEffect(() => {
    if (picture === undefined) return;
    // A picture in memory has an address only as long as it is shown.
    const address = URL.createObjectURL(picture);
    const images = [...(box.current?.querySelectorAll("img") ?? [])];
    for (const image of images) image.src = address;
    return () => {
      // First from the images: one that has not begun to load yet would ask for an address that is gone.
      for (const image of images) image.removeAttribute("src");
      URL.revokeObjectURL(address);
    };
  }, [picture]);
  return (
    <span ref={box} className="now-bar-cover" aria-hidden="true">
      {picture && (
        <>
          {/* The same shape as on the shelf: a square picture stands whole, and itself, blurred, fills the rest. */}
          <img className="now-bar-fill" alt="" draggable={false} />
          <img
            alt=""
            draggable={false}
            onError={() => {
              setUnusable(picture);
            }}
          />
        </>
      )}
    </span>
  );
}
