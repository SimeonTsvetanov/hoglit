import { expect, it } from "vitest";
import { valueOf } from "@app/core/contracts/kit";
import { epubOpener } from "./opener.ts";
import { fileOf, makeEpub } from "./test/epub-files.ts";

const CHAPTER = `<html><head><title>No text of the book</title></head>
<body>1 &lt; 2 &amp;amp; <![CDATA[<script>alert("sea")</script>]]><script>hidden</script></body></html>`;

it("gives the bare text of a chapter, in which nothing can become a tag or run", async () => {
  const book = makeEpub({
    metadata: '<dc:language>bg"onload="</dc:language>',
    files: { "OEBPS/one.xhtml": CHAPTER },
  });
  const publication = valueOf(await epubOpener.open(fileOf(book)), "the book");
  const { html } = valueOf(await publication.loadChapter(0), "the chapter");
  expect(html).toBe(
    '<!doctype html><html lang="bg&quot;onload=&quot;"><head><title></title></head><body><p>' +
      "1 &lt; 2 &amp;amp; &lt;script>alert(&quot;sea&quot;)&lt;/script></p></body></html>",
  );
});

it("counts the text that it gives", async () => {
  const chapter = "<html><body>\n  <p>Once <b>there</b>\n was</p>\n</body></html>";
  const book = makeEpub({ files: { "OEBPS/one.xhtml": chapter } });
  const publication = valueOf(await epubOpener.open(fileOf(book)), "the book");
  const { html } = valueOf(await publication.loadChapter(0), "the chapter");
  const [, text = ""] = /<p>(.*)<\/p>/s.exec(html) ?? [];
  const { chapters } = valueOf(await publication.countOutline(), "the outline");
  expect(chapters).toEqual([{ characters: text.length, words: 3 }]);
  expect(text.trim()).toBe("Once there\n was");
});
