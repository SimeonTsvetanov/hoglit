import { expect, it } from "vitest";
import { bodyOfText, contentsOf, openPlain } from "./test/open-plain.ts";

it("reads Markdown with its table, its list and its code", async () => {
  const text = "# Sea\n\nA *b* **c** ~~d~~ `e`\n\n- one\n- two\n\n| a |\n|---|\n| 1 |\n\n> said\n";
  const body = (await bodyOfText(text)).replaceAll(/\s*\n\s*/g, "");
  expect(body).toContain("<p>A <em>b</em> <strong>c</strong> <del>d</del> <code>e</code></p>");
  expect(body).toContain("<ul><li>one</li><li>two</li></ul>");
  expect(body).toContain("<th>a</th>");
  expect(body).toContain("<blockquote><p>said</p></blockquote>");
});

it("takes the title from the lines in front, else from the only large title", async () => {
  const front = '---\ntitle: "The sea"\nauthor: Mira Hill\nlang: en\n---\n';
  expect(await openPlain(`${front}\n# One\n\nText.`)).toMatchObject({
    format: "md",
    title: "The sea",
    authors: ["Mira Hill"],
    language: "en",
  });
  expect(await openPlain("# One\n\n## Two\n\nText.")).toMatchObject({ title: "One" });
});

it("cuts at the titles under that of the book", async () => {
  expect(
    await contentsOf("# Sea\n\n## One\n\nText.\n\n### In it\n\nText.\n\n## Two\n\nText."),
  ).toEqual([
    ["One", 0, 0],
    ["In it", 1, 0],
    ["Two", 0, 1],
  ]);
});

it("takes a text with an asterisk or a number for no Markdown", async () => {
  expect((await openPlain("5 * 3 = 15\n\n#1 in the world")).format).toBe("txt");
});
