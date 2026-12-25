// The picture on a cover: from the private folder of the app to an address that an <img> can show.
import type { Edition, ModuleContext } from "@app/core/contracts";
import { type StoredFilesPort, storedFilesPort } from "@app/platform/storage";
import { type RefObject, useEffect, useRef, useState } from "react";
import { whenNear } from "./when-near.ts";

/** What is known of the picture of a book. `"none"`: it has none that can be shown, so the app draws a cover. */
export type CoverPicture = "waiting" | "none" | { readonly address: string };

/** The picture, and what a component does for it. */
interface CoverPictureInUse {
  readonly picture: CoverPicture;
  /** Belongs on the box of the cover: the picture is opened when that comes near. */
  readonly box: RefObject<HTMLSpanElement | null>;
  /** Call it when the browser cannot draw the picture. */
  readonly giveUp: () => void;
}

/**
 * Opens the picture of a cover as soon as its box is about to be seen, because of 500 covers a window shows ten. Its bytes
 * stay on the disk until the browser draws it, and its address ends together with the component.
 */
export function useCoverPicture(
  cover: Edition["cover"],
  { bodyOf }: ModuleContext,
): CoverPictureInUse {
  // The parts and not the object: that is a new one each time the shelf is read, and the picture is still the same.
  const { fingerprint, mediaType } = cover ?? {};
  const box = useRef<HTMLSpanElement>(null);
  const [picture, setPicture] = useState<CoverPicture>(
    fingerprint === undefined ? "none" : "waiting",
  );
  useEffect(() => {
    if (box.current === null || fingerprint === undefined || mediaType === undefined) return;
    let address: string | undefined;
    let isOver = false;
    const open = async (): Promise<void> => {
      const blob = await openPicture(bodyOf(storedFilesPort), fingerprint, mediaType);
      if (isOver) return;
      address = blob && URL.createObjectURL(blob);
      setPicture(address === undefined ? "none" : { address });
    };
    const stopWaiting = whenNear(box.current, () => void open());
    return () => {
      isOver = true;
      stopWaiting();
      if (address !== undefined) URL.revokeObjectURL(address);
    };
  }, [bodyOf, fingerprint, mediaType]);
  return {
    picture,
    box,
    giveUp: () => {
      setPicture("none");
    },
  };
}

/** Returns the picture with its type, or `undefined` when it is not there: a cover is no reason to alarm the reader. */
async function openPicture(
  files: StoredFilesPort,
  fingerprint: string,
  mediaType: string,
): Promise<Blob | undefined> {
  const file = await files.open(fingerprint);
  return file.ok ? file.value?.blob?.slice(0, file.value.size, mediaType) : undefined;
}
