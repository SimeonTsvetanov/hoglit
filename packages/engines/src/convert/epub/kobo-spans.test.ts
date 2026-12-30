// The numbers that a Kobo looks for in a chapter.
import { expect, it } from "vitest";
import { element, elementsOf, textIn } from "../tree/node.ts";
import { addKoboSpans } from "./kobo-spans.ts";

it("numbers each sentence within its paragraph, and changes no letter", () => {
  const body = element("body", [
    element("p", ["It rained. ", element("em", ["He"]), " slept."]),
    element("p", ["Then it was day."]),
  ]);
  const made = addKoboSpans(body);
  const spans = [...elementsOf(made)].filter(
    ({ attributes }) => attributes.get("class") === "koboSpan",
  );
  expect(spans.map((span) => [span.attributes.get("id"), textIn(span)])).toEqual([
    ["kobo.1.1", "It rained. "],
    ["kobo.1.2", "He"],
    ["kobo.1.3", " slept."],
    ["kobo.2.1", "Then it was day."],
  ]);
  expect(textIn(made)).toBe(textIn(body));
});
