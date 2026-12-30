// The catalogue of Project Gutenberg, read from a made-up description in the form that it has.
import { expect, it } from "vitest";
import { readCatalogue, readDescription, turnName } from "./gutenberg.ts";

const describeBook = ({ title = "The Sea", type = "Text", languages = ["en"] } = {}): string => `
<rdf:RDF><pgterms:ebook rdf:about="ebooks/7">
<dcterms:title>${title}</dcterms:title>
<dcterms:creator><pgterms:agent rdf:about="2009/agents/1"><pgterms:name>Lee, Ada (Ada Mary)</pgterms:name>
<pgterms:deathdate rdf:datatype="#integer">1900</pgterms:deathdate></pgterms:agent></dcterms:creator>
<marcrel:trl><pgterms:agent rdf:about="2009/agents/2"><pgterms:name>Roe, Jo</pgterms:name></pgterms:agent></marcrel:trl>
${languages.map((one) => `<dcterms:language><rdf:Description><rdf:value rdf:datatype="#t">${one}</rdf:value></rdf:Description></dcterms:language>`).join("")}
<dcterms:type><rdf:Description><rdf:value>${type}</rdf:value></rdf:Description></dcterms:type>
<pgterms:bookshelf><rdf:Description><rdf:value>Adventure &amp; Sea</rdf:value></rdf:Description></pgterms:bookshelf>
<pgterms:downloads rdf:datatype="#integer">42</pgterms:downloads>
<dcterms:hasFormat><pgterms:file rdf:about="https://www.gutenberg.org/ebooks/7.epub3.images">
<dcterms:extent rdf:datatype="#integer">2048</dcterms:extent></pgterms:file></dcterms:hasFormat>
</pgterms:ebook></rdf:RDF>`;

const SEA = {
  id: 7,
  title: "The Sea",
  author: "Ada Lee",
  deaths: [1900, undefined],
  language: "en",
  much: 2,
  shelves: ["Adventure & Sea"],
  downloads: 42,
};

it("reads who, what, how much and how often", () => {
  expect(readDescription(describeBook())).toEqual(SEA);
});

it("reads nothing of a recording, and of a book in two languages", () => {
  expect(readDescription(describeBook({ type: "Sound" }))).toBeUndefined();
  expect(readDescription(describeBook({ languages: ["en", "bg"] }))).toBeUndefined();
});

it.each(["The Sea\nA tale", "The Sea : $b A tale", " The  Sea "])(
  "keeps the title of %j",
  (title) => {
    expect(readDescription(describeBook({ title }))?.title).toBe("The Sea");
  },
);

it("finds each description in a stream, wherever it is cut", async () => {
  async function* cut(): AsyncGenerator<string> {
    for (const piece of (describeBook() + describeBook()).match(/[\s\S]{1,97}/g) ?? []) {
      yield await Promise.resolve(piece);
    }
  }
  const found = [];
  for await (const book of readCatalogue(cut())) found.push(book);
  expect(found).toEqual([SEA, SEA]);
});

it("turns a name round", () => {
  expect(turnName("Austen, Jane")).toBe("Jane Austen");
  expect(turnName("Homer")).toBe("Homer");
  expect(turnName("Doyle, Arthur Conan, Sir")).toBe("Arthur Conan Doyle Sir");
});
