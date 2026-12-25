// Lets every module that adds something to an open book begin with it and end with it.
import { useEffect } from "react";
import type { FollowBook } from "../../shell/layers/index.ts";
import { useRegistry, useRunningModules } from "../../shell/registry/index.ts";

/** Runs what the modules have for `reader.opened`, from the first page on until the book closes. */
export function useFollowers(bookId: string, isOpen: boolean): void {
  const modules = useRunningModules();
  const registry = useRegistry();
  useEffect(() => {
    if (!isOpen) return;
    const ends: (() => void)[] = [];
    let isOver = false;
    for (const of of modules) {
      const load = "slots" in of ? of.slots["reader.opened"] : undefined;
      load?.().then(
        (part) => {
          const follow = part as FollowBook; // because `Feature` has checked the slot
          if (!isOver) ends.push(follow(bookId, registry.contextOf(of.id)));
        },
        (cause: unknown) => {
          console.error(
            `${of.id} did not come to the open book. The book can be read without it:`,
            cause,
          );
        },
      );
    }
    return () => {
      isOver = true;
      for (const end of ends) end();
    };
  }, [bookId, isOpen, modules, registry]);
}
