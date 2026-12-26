import { expect, it } from "vitest";
import { listFolders, listPages } from "./list-pages.ts";

it("counts as a reader does, and leaves out what is no page", () => {
  expect(
    listPages(["p10.jpg", "p9.JPG", "p1.webp", ".hidden.jpg", "__MACOSX/p1.jpg", "a.txt"]),
  ).toEqual(["p1.webp", "p9.JPG", "p10.jpg"]);
});

it("reads one folder after the other, and first what lies beside them", () => {
  const paths = ["Part 10/1.png", "Part 2/2.png", "Part 2/1.png", "cover.png", "Part 2/more/1.png"];
  const pages = ["cover.png", "Part 2/1.png", "Part 2/2.png", "Part 2/more/1.png", "Part 10/1.png"];
  expect(listPages(paths)).toEqual(pages);
  expect(listFolders(pages)).toEqual([
    { title: "Part 2", page: 1 },
    { title: "more", page: 3 },
    { title: "Part 10", page: 4 },
  ]);
});

it("takes one folder around all pages for no chapter", () => {
  expect(listFolders(["The sea/1.png", "The sea/2.png"])).toEqual([]);
  expect(listFolders(["1.png", "2.png"])).toEqual([]);
});
