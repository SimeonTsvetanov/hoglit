// Whether a drawing is there already, so that the hedgehog changes its face in one moment, or not at all without a connection.
import { useEffect, useState } from "react";

/** Fetches the drawing and returns `true` once it can be shown. */
export function useLoaded(address: string): boolean {
  const [loaded, setLoaded] = useState<string>();
  useEffect(() => {
    let isOver = false;
    const image = new Image();
    image.src = address;
    image.decode().then(
      () => {
        if (!isOver) setLoaded(address);
      },
      () => undefined, // it keeps the face that it has
    );
    return () => {
      isOver = true;
    };
  }, [address]);
  return loaded === address;
}
