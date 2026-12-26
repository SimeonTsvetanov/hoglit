// What the running modules have for one place on a screen of another module.
import type { ReactNode } from "react";
import { useRunningModules } from "../../registry/index.ts";
import type { PlainSlot } from "../feature.ts";
import { Part } from "./part.tsx";

/**
 * Draws the part of every running module that has one for a slot, one after another. Nothing when there is none.
 *
 * @example
 * <SlotParts slot="shelf.news" />
 */
export function SlotParts({ slot }: { readonly slot: PlainSlot }): ReactNode {
  return useRunningModules().map((of) => {
    const load = "slots" in of ? of.slots[slot] : undefined;
    return load && <Part key={of.id} of={of} load={load} />;
  });
}

/** Tells whether a running module has a part for a slot, for a screen that has to make room for it. */
export function useHasPart(slot: PlainSlot): boolean {
  return useRunningModules().some((of) => "slots" in of && of.slots[slot] !== undefined);
}
