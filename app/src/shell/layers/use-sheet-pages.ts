// The pages inside a sheet (`onBack` of Sheet): each begins at its top and never without a focus, and Escape goes one page back.
import { type KeyboardEvent, type RefObject, useEffect, useLayoutEffect } from "react";

interface SheetPages {
  readonly title: string;
  /** Leads back to the first page. Missing there, and in a sheet without pages. */
  readonly onBack: (() => void) | undefined;
  /** What scrolls. */
  readonly content: RefObject<HTMLElement | null>;
  readonly heading: RefObject<HTMLElement | null>;
}

/** Follows the page that is open. Returns what the panel does with a key. */
export function useSheetPages(pages: SheetPages): (event: KeyboardEvent) => void {
  const { title, onBack, content, heading } = pages;
  const page = onBack === undefined ? undefined : title;
  useLayoutEffect(() => {
    // Whoever comes back is led to their button afterwards, by its focus.
    content.current?.scrollTo({ top: 0, behavior: "instant" });
  }, [page, content]);
  useEffect(() => {
    // The button that led here is gone, and has taken the focus along.
    if (document.activeElement === document.body) heading.current?.focus({ preventScroll: true });
  }, [page, heading]);
  return (event) => {
    if (event.key !== "Escape" || onBack === undefined) return;
    event.preventDefault(); // or the whole sheet would close
    onBack();
  };
}
