// The way from the list to the page.
import type { PageMark } from "@app/core/contracts";
import { closeScreen } from "../../shell/layers/index.ts";
import type { OpenBook } from "../../shell/reading/index.ts";
import type { FoundLine } from "./describe-found.ts";

/** Who lays these marks on the page. */
const OWNER = "feature.search";

/** Closes the list, goes to a place, and marks it with all others of the list. The next Back returns to the page before. */
export function goToFound(book: OpenBook, chosen: FoundLine, all: readonly FoundLine[]): void {
  closeScreen("sheet.search");
  book.mark(OWNER, all.map(markOf));
  book.goTo(chosen.from);
}

/** Takes the marks off the page. */
export function clearFound(book: OpenBook): void {
  book.mark(OWNER, []);
}

const markOf = ({ id, from, to }: FoundLine): PageMark => ({
  id: `found-${id}`,
  tone: "found",
  from,
  to,
  isOnlySeen: true,
});
