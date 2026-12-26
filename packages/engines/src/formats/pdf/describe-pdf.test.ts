import { describe, expect, it } from "vitest";
import { cleanTitle, splitAuthors } from "./describe-pdf.ts";

describe("cleanTitle", () => {
  it.each([
    ["The sea", "The sea"],
    ["Microsoft Word - The sea", "The sea"],
    ["Microsoft Word - sea final.doc", ""],
    ["sea_v2.indd", ""],
    ["Untitled", ""],
    ["Без име", ""],
    ["Document1", ""],
    ["Documents of the sea", "Documents of the sea"],
  ])("takes %j as %j", (written, title) => {
    expect(cleanTitle(written)).toBe(title);
  });
});

describe("splitAuthors", () => {
  it.each([
    ["Mira Hill", ["Mira Hill"]],
    ["Mira Hill; Ivo Penev ;", ["Mira Hill", "Ivo Penev"]],
    ["Hill, Mira; Penev, Ivo", ["Hill, Mira", "Penev, Ivo"]],
    ["Mira Hill, Ivo Penev", ["Mira Hill", "Ivo Penev"]],
    ["Hill, Mira", ["Hill, Mira"]],
    ["", []],
  ])("reads %j", (written, authors) => {
    expect(splitAuthors(written)).toEqual(authors);
  });
});
