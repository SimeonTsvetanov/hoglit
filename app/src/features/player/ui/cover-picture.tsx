// The cover of the recording, large. It says nothing that the title below it does not say, so nobody hears it.
import { type ReactNode, useEffect, useRef, useState } from "react";

/** Shows the picture, or a quiet evening at sea when the recording has none that the browser can draw. */
export function CoverPicture({ cover }: { readonly cover: Blob | undefined }): ReactNode {
  const [unusable, setUnusable] = useState<Blob>();
  return (
    <div className="player-cover" aria-hidden="true">
      {cover === undefined || cover === unusable ? (
        <div className="player-cover-drawn" />
      ) : (
        <Picture
          picture={cover}
          giveUp={() => {
            setUnusable(cover);
          }}
        />
      )}
    </div>
  );
}

interface PictureProps {
  readonly picture: Blob;
  readonly giveUp: () => void;
}

/** A picture in memory. It has an address only as long as it is shown. */
function Picture({ picture, giveUp }: PictureProps): ReactNode {
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const address = URL.createObjectURL(picture);
    if (image.current) image.current.src = address;
    return () => {
      URL.revokeObjectURL(address);
    };
  }, [picture]);
  return <img ref={image} alt="" draggable={false} onError={giveUp} />;
}
