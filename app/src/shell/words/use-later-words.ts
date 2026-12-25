// Texts that only a rare screen needs, apart from those that a module has from the first moment on.
import type { WordFiles } from "@app/core/contracts";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useAppWords } from "./use-words.ts";

/**
 * Loads word files that the manifest does not name, and says when `useWords` can read them. For a module with many texts on a
 * screen that few open: everybody keeps the texts of the manifest at the first visit.
 *
 * @returns `"missing"` when they do not load, as without a connection. The next time it is drawn it tries again.
 *
 * @example
 * if (useLaterWords(cabinetWords) !== "there") return null;
 * return <Cabinet />; // its components read them with useWords(cabinetWords)
 */
export function useLaterWords(files: WordFiles): "loading" | "there" | "missing" {
  const { subscribe, textsOf, load } = useAppWords();
  const isThere = useSyncExternalStore(subscribe, () => textsOf(files) !== undefined);
  const [isMissing, setIsMissing] = useState(false);
  useEffect(() => {
    load(files).catch(() => {
      setIsMissing(true);
    });
  }, [files, load]);
  if (isThere) return "there";
  return isMissing ? "missing" : "loading";
}
