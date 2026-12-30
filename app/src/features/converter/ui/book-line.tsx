// The book in hand: its cover, its title and who wrote it.
import type { Picture } from "@app/core/contracts";
import { type ReactNode, useEffect, useRef } from "react";
import type { SourceBook } from "../open-source.ts";

/** Draws it. Without a cover there are only the words. */
export function BookLine({ book }: { readonly book: SourceBook }): ReactNode {
  const { title, authors, cover } = book;
  return (
    <div className="converter-book">
      {cover !== undefined && <Cover picture={cover} />}
      <div>
        <h2>{title}</h2>
        {authors.length > 0 && <p>{authors.join(", ")}</p>}
      </div>
    </div>
  );
}

/** A picture in memory. It has an address only as long as it is shown. */
function Cover({ picture }: { readonly picture: Picture }): ReactNode {
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const address = URL.createObjectURL(new Blob([picture.bytes], { type: picture.mediaType }));
    if (image.current) image.current.src = address;
    return () => {
      URL.revokeObjectURL(address);
    };
  }, [picture]);
  return <img ref={image} alt="" />;
}
