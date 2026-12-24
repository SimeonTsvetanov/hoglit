// One of the fixed parts of the room, inside a drawing.
import type { ReactNode } from "react";
import { PICTURES } from "../../pictures.ts";

/** Puts a picture where it belongs. */
export function Picture({ of }: { readonly of: keyof typeof PICTURES }): ReactNode {
  const { src, x, y, width, height } = PICTURES[of];
  return <image href={src} x={x} y={y} width={width} height={height} />;
}
