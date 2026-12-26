// The cover of the recording, large. It flies here from the shelf, and back when the player is closed. It says nothing that the title below it does not say, so nobody hears it.
import { type ReactNode, type Ref, useEffect, useRef, useState } from "react";

interface CoverPictureProps {
  /** Its only child is what is seen. */
  readonly ref: Ref<HTMLDivElement>;
  readonly cover: Blob | undefined;
}

/** Shows the picture, or a quiet evening at sea when the recording has none that the browser can draw. */
export function CoverPicture({ ref, cover }: CoverPictureProps): ReactNode {
  const [unusable, setUnusable] = useState<Blob>();
  return (
    <div ref={ref} className="player-cover" aria-hidden="true">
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
