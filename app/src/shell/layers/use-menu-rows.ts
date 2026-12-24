// The rows of the menu with their texts. Each text belongs to the module of its row, whose words may not have been needed yet.
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useRunningModules } from "../registry/index.ts";
import { useAppWords } from "../words/index.ts";
import type { MenuPlace } from "@app/core/contracts";
import type { ScreenName } from "./feature.ts";
import { listMenu, type MenuItem } from "./list-menu.ts";

/** One row, as it is drawn. */
export interface MenuRow {
  readonly opens: ScreenName;
  readonly place: MenuPlace;
  readonly text: string;
}

/**
 * Returns the rows of all modules that are on, or nothing until every text is there: rows that come one by one would move
 * under the finger.
 *
 * @throws What went wrong when the texts did not load, while drawing: `Part` then says so and can try again.
 */
export function useMenuRows(): readonly MenuRow[] {
  const running = useRunningModules();
  const items = useMemo(() => listMenu(running), [running]);
  const words = useAppWords();
  const [failure, setFailure] = useState<{ readonly cause: unknown }>();
  const textOf = ({ of, label }: MenuItem): string | undefined => {
    // A label is a key by the check of the words (scripts/words), which the compiler cannot know here.
    const texts: Readonly<Record<string, string>> | undefined = of.words && words.textsOf(of.words);
    return texts?.[label];
  };
  const isWhole = useSyncExternalStore(words.subscribe, () =>
    items.every((item) => textOf(item) !== undefined),
  );
  useSyncExternalStore(words.subscribe, words.language); // the texts are others when the language is
  useEffect(() => {
    if (isWhole) return;
    Promise.all(items.flatMap(({ of }) => (of.words ? [words.load(of.words)] : []))).catch(
      (cause: unknown) => {
        setFailure({ cause });
      },
    );
  }, [isWhole, items, words]);
  if (failure !== undefined) throw failure.cause;
  return isWhole
    ? items.map((item) => ({ opens: item.opens, place: item.place, text: textOf(item) ?? "" }))
    : [];
}
