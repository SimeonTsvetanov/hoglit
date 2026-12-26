import { expect, it } from "vitest";
import { valueOf } from "@app/core/contracts/kit";
import { bodyOf, chapterOf } from "@app/engines/books/kit";
import { contentsOf, openPlain } from "./test/open-plain.ts";

it.each([
  [
    "its title, its author and its language",
    '<html lang="bg"><head><title> The\n sea </title><meta name="author" content="Mira Hill"></head>',
    { title: "The sea", authors: ["Mira Hill"], language: "bg" },
  ],
  [
    "the author as a library writes them",
    '<html><meta name="dc.creator" content="Hill, Mira, 1832-1898"><body>a',
    { title: "", authors: ["Mira Hill"] },
  ],
  [
    "its only large heading when it has no title",
    "<html><body><h1>The sea</h1>a",
    { title: "The sea" },
  ],
])("reads of a page %s", async (_, page, expected) => {
  expect(await openPlain(page)).toMatchObject({ format: "html", ...expected });
});

it("finds the chapters in boxes, and one box around them all", async () => {
  const chapter = (title: string): string =>
    `<div class="chapter"><h2>${title}</h2><p>Text.</p></div>`;
  const page = `<html><body><div id="all"><h1>The sea</h1>${chapter("One")}${chapter("Two")}</div></body></html>`;
  expect(await contentsOf(page)).toEqual([
    ["One", 0, 0],
    ["Two", 0, 1],
  ]);
});

it("keeps the styles of a page without the addresses in them, and nothing that runs", async () => {
  const page =
    "<html><head><style>p{color:red;background:url(http://x.example/a.png)}</style></head><body><script>alert(1)</script><p onclick='a()'>Sea</p></body></html>";
  const { html, styles } = valueOf(await (await openPlain(page)).loadChapter(0), "the chapter");
  expect(html).not.toMatch(/alert|onclick/);
  expect(styles.join("")).toContain("color:red");
  expect(styles.join("")).not.toContain("x.example");
});

it("shows a picture that the page carries, and none from elsewhere", async () => {
  const picture = "data:image/png;base64,iVBORw0KGgoB";
  const book = await openPlain(
    `<html><body><img src="${picture}"><img src="http://x.example/a.png"></body></html>`,
  );
  expect(bodyOf(await chapterOf(book))).toBe('<img data-picture="p0"><img>');
  expect(valueOf(await book.loadPicture("p0"), "the picture").mediaType).toBe("image/png");
});

it("says that a picture is damaged whose letters are none", async () => {
  const book = await openPlain('<html><body><img src="data:image/png;base64,***"></body></html>');
  await chapterOf(book);
  expect(await book.loadPicture("p0")).toMatchObject({ error: { code: "READER_FILE_DAMAGED" } });
});
