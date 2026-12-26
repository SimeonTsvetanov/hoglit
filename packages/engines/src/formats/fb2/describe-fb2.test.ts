import { expect, it } from "vitest";
import { readMarkup } from "@app/engines/books";
import { describeFb2 } from "./describe-fb2.ts";

const read = (info: string) => describeFb2(readMarkup(`<title-info>${info}</title-info>`));

it.each([
  [
    "all parts of a name",
    "<first-name>A</first-name><middle-name>B</middle-name><last-name>C</last-name>",
    ["A B C"],
  ],
  ["the other name when it has none", "<nickname>Sea</nickname>", ["Sea"]],
  ["nothing for an empty one", "<first-name> </first-name>", []],
])("reads of an author %s", (_, author, authors) => {
  expect(read(`<author>${author}</author>`).authors).toEqual(authors);
});

it("reads the title, the language and the series", () => {
  const said = read(
    '<book-title>The\n sea</book-title><lang> bg </lang><sequence name="Waters" number="2"/>',
  );
  expect(said).toMatchObject({
    title: "The sea",
    language: "bg",
    series: { name: "Waters", number: 2 },
  });
});

it("says nothing of what is not there", () => {
  expect(read('<sequence name=""/>')).toEqual({ title: "", authors: [] });
});

it("does not take the title of the book from which it was translated", () => {
  const head = "<src-title-info><book-title>Mer</book-title></src-title-info>";
  expect(describeFb2(readMarkup(head)).title).toBe("");
});
