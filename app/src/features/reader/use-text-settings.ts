// The text settings of a book, for the sheet that changes them.
import type { Failure, ModuleContext } from "@app/core/contracts";
import type { ReadingSettings } from "@app/core/library";
import { useEffect, useState } from "react";
import { bringFont } from "./bring-font.ts";
import { openTextSettings, type TextSettings } from "./text-settings.ts";

/** What the sheet shows, and how it changes that. */
interface TextSettingsInUse {
  readonly settings: ReadingSettings;
  readonly choose: (change: ReadingSettings) => void;
  /** Shows it on the pages and keeps nothing yet. */
  readonly show: (change: ReadingSettings) => void;
  /** Why the last choice was not kept: the pages show it all the same, until they are closed. Or why its font has not come. */
  readonly failure: Failure | undefined;
}

/** Reads the settings of a book. `undefined` for the moment until they are there. */
export function useTextSettings(
  context: ModuleContext,
  bookId: string | undefined,
): TextSettingsInUse | undefined {
  const [opened, setOpened] = useState<{
    readonly settings: ReadingSettings;
    readonly from: TextSettings;
  }>();
  const [failure, setFailure] = useState<Failure>();
  useEffect(() => {
    const from = openTextSettings(context, bookId);
    const end = from.subscribe(() => {
      setOpened({ settings: from.current(), from });
    });
    return () => {
      end();
      from.end();
    };
  }, [context, bookId]);
  if (opened === undefined) return undefined;
  const choose = async (change: ReadingSettings): Promise<void> => {
    setFailure(undefined); // gone before the new try: a note that comes again is also read out again
    const kept = await opened.from.choose(change);
    if (!kept.ok) setFailure(kept.error);
    if (change.font === undefined) return;
    const font = await bringFont(context, change.font); // the same try as that of the pages
    if (!font.ok) setFailure(font.error);
  };
  return {
    settings: opened.settings,
    choose: (change) => void choose(change),
    show: opened.from.show,
    failure,
  };
}
