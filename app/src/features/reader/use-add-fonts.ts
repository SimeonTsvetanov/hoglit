// "Add a font": the file window, and then what reads the files. That part is loaded when somebody first needs it.
import type { Failure, ModuleContext } from "@app/core/contracts";
import { filesPort } from "@app/platform/files";
import { useState } from "react";
import { loadFontFiles } from "./load-font-files.ts";
import { endFontRemoval, reloadOwnFonts } from "./own-fonts.ts";

/** What the sheet shows of it. */
interface AddingFonts {
  readonly isAdding: boolean;
  readonly failure: Failure | undefined;
  /** Opens the file window. Called directly by a tap. */
  readonly add: () => void;
}

/**
 * Lets the reader add fonts from files, and tells what came of it.
 *
 * @param onAdded - Gets the id of the first font that was added.
 */
export function useAddFonts(context: ModuleContext, onAdded: (id: string) => void): AddingFonts {
  const [isAdding, setIsAdding] = useState(false);
  const [failure, setFailure] = useState<Failure>();
  const add = async (): Promise<void> => {
    const files = await context.bodyOf(filesPort).pick({ several: true });
    if (files.length === 0) return;
    setFailure(undefined);
    setIsAdding(true);
    try {
      await endFontRemoval(); // the same font may be among them
      const loaded = await loadFontFiles();
      if (!loaded.ok) {
        setFailure(loaded.error);
        return;
      }
      const added = await loaded.value.addFonts(context, files);
      await reloadOwnFonts(context);
      const [first] = added.ids;
      if (first !== undefined) onAdded(first);
      setFailure(added.failure);
    } finally {
      setIsAdding(false);
    }
  };
  return { isAdding, failure, add: () => void add() };
}
