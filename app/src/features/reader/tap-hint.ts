// The hint of the first book: three bands that show where a tap does something (docs/SPEC.md S-009).
import type { ModuleContext } from "@app/core/contracts";
import { saveChoice, storagePort } from "@app/platform/storage";
import { useEffect, useState } from "react";
import { HINT } from "./records.ts";

const TAP_BANDS = "feature.reader.tap-bands";
/** Long enough to read three short labels, and gone before it is in the way. */
const SHOWN_MS = 3000;

/** The hint, for the screen that draws it. */
interface TapHint {
  readonly isShown: boolean;
  /** The reader has tapped, and needs it no more. */
  readonly hide: () => void;
}

/** Shows the hint once on this device: for three seconds, from the moment the first page can be read, or until `hide`. */
export function useTapHint(context: ModuleContext, isOpen: boolean): TapHint {
  const [isShown, setIsShown] = useState(false);
  useEffect(() => {
    if (!isOpen) return;
    let isLeft = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    void claimHint(context).then((isFirst) => {
      if (!isFirst || isLeft) return;
      setIsShown(true);
      timer = setTimeout(setIsShown, SHOWN_MS, false);
    });
    return () => {
      isLeft = true;
      clearTimeout(timer);
    };
  }, [context, isOpen]);
  return {
    isShown,
    hide: () => {
      setIsShown(false);
    },
  };
}

/**
 * Tells whether the hint was never shown, and writes down that it is now: before it is seen, so that it does not come back
 * after a kill. When the storage cannot say, it stays away.
 */
async function claimHint({ bodyOf }: ModuleContext): Promise<boolean> {
  const storage = bodyOf(storagePort);
  const known = await storage.read(HINT, TAP_BANDS);
  if (!known.ok || known.value?.isShown === true) return false;
  await saveChoice(storage, { kind: HINT, id: TAP_BANDS, fields: () => ({ isShown: true }) });
  return true;
}
