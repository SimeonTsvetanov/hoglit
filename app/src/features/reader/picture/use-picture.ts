// Puts a picture into an element, for as long as the component is there.
import { openPicture, type ShownPicture } from "@app/engines/fixed/picture";
import { type RefObject, useEffect, useEffectEvent, useState } from "react";
import { shortTime } from "../../../shell/look/index.ts";
import type { LookedAt } from "./looked-at.ts";

/** Whether it can be seen already. */
type PictureState = "opening" | "there" | "failed";

/**
 * Shows the picture in the element of `box`, where the hands make it larger.
 *
 * @param onBeside - Hears of a tap on the room around it.
 */
export function usePicture(
  box: RefObject<HTMLElement | null>,
  { picture, description }: LookedAt,
  onBeside: () => void,
): PictureState {
  const [state, setState] = useState<PictureState>("opening");
  const tellBeside = useEffectEvent(onBeside);
  useEffect(() => {
    const host = box.current;
    if (host === null) return undefined;
    let isGone = false;
    let shown: ShownPicture | undefined;
    const open = async (): Promise<void> => {
      shown = await openPicture({
        ...{ host, picture, description, slideMs: shortTime },
        // Lines drawn on nothing are meant for paper, also when the page of the reader is dark.
        paperColour: "var(--look-page-paper)",
        onBeside: () => {
          tellBeside();
        },
      });
      if (isGone) shown?.close();
      else setState(shown === undefined ? "failed" : "there");
    };
    void open();
    return () => {
      isGone = true;
      shown?.close();
    };
  }, [box, picture, description]);
  return state;
}
