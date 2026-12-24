// The chapter without its cleaning, to try whether the other walls hold alone. Only the tests may do this.
import type { ChapterDocument } from "@app/core/contracts";
import type { ChapterFrameDocument } from "../../../../packages/engines/src/vendor/foliate-js/paginator.js";
import type { Walls } from "../../../../packages/engines/src/pages/open-pages.ts";
import { makeSheet } from "../../../../packages/engines/src/pages/prepare-chapter.ts";

/** Puts a chapter into its frame as the book has it, with its head, its scripts and its addresses. */
export const prepareRaw: Walls["prepare"] = (chapter) => [
  {
    text: "",
    language: "",
    findSentenceStart: (offset) => offset,
    fill: (frame) => fillRaw(frame, chapter),
    inks: [],
  },
];

function fillRaw(frame: ChapterFrameDocument, { html, styles }: ChapterDocument): readonly [] {
  const page = new DOMParser().parseFromString(html, "text/html");
  frame.head.append(...page.head.childNodes);
  frame.body.replaceWith(page.body);
  // A script that another document has read never runs, so without a new element in its place nothing would be tried.
  for (const script of [...frame.scripts]) script.replaceWith(copyOf(script, frame));
  frame.setBookSheets(styles.map((text) => makeSheet(frame, text)));
  return [];
}

function copyOf(script: HTMLScriptElement, frame: Document): HTMLScriptElement {
  const copy = frame.createElement("script");
  for (const { name, value } of script.attributes) copy.setAttribute(name, value);
  copy.textContent = script.textContent;
  return copy;
}
