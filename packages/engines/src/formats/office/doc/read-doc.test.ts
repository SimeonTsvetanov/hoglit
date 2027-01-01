import { describe, expect, it } from "vitest";
import { type DocLine, makeDoc, makePage } from "@app/samples";
import { valueOf } from "@app/core/contracts/kit";
import { bodyOf, chapterOf } from "@app/engines/books/kit";
import { bodyOfDoc, openOffice } from "../test/open-office.ts";

const PAGE = makePage({ width: 20, height: 30, colours: [[40, 110, 200]] });
const line = (...pieces: DocLine["pieces"]): DocLine => ({ pieces });
const BOLD = [0x0835, 1] as const;

describe("the letters of a DOC", () => {
  it.each([
    ["bold", [BOLD], "<p>a <b>sea</b></p>"],
    [
      "slanted and under a line",
      [
        [0x0836, 1],
        [0x2a3e, 1],
      ],
      "<p>a <i><u>sea</u></i></p>",
    ],
    ["above the line", [[0x2a48, 1]], "<p>a <sup>sea</sup></p>"],
    ["hidden", [[0x083c, 1]], "<p>a</p>"],
    ["deleted while changes were kept", [[0x0800, 1]], "<p>a</p>"],
    ["not as its style, which is not bold", [[0x0835, 0x81]], "<p>a <b>sea</b></p>"],
    ["behind a setting with a length of its own", [[0xca4a, 2, 9, 9], BOLD], "<p>a <b>sea</b></p>"],
  ] as const)("can be %s", async (_, set, body) => {
    expect(await bodyOfDoc({ lines: [line("a ", { text: "sea", set })] })).toBe(body);
  });

  it("are the same with one byte each", async () => {
    const lines = [line("caf\u00e9 ", { text: "sea", set: [BOLD] }, " there")];
    const body = "<p>caf\u00e9 <b>sea</b> there</p>";
    expect(await bodyOfDoc({ lines, isOneByte: true })).toBe(body);
    expect(await bodyOfDoc({ lines })).toBe(body);
  });

  it("have signs among them that only Word knows", async () => {
    const lines = [line("one\x0btwo\x1ethree\x1ffour\x05")];
    expect(await bodyOfDoc({ lines })).toBe("<p>one<br>two\u2011three\u00adfour</p>");
  });
});

describe("the paragraphs of a DOC", () => {
  it("stand in the middle, in lists and in tables", async () => {
    const counted = (list: number, depth = 0): Partial<DocLine> => ({
      set: [
        [0x260a, depth],
        [0x460b, list, 0],
      ],
    });
    const cell = { end: "\x07", set: [[0x2416, 1]] } as const;
    const body = await bodyOfDoc({
      lists: [
        [
          [0, "\0."],
          [4, "\x01)"],
        ],
        [[23, "\u00b7"]],
      ],
      lines: [
        { ...line("* * *"), set: [[0x2403, 1]] },
        { ...line("one"), ...counted(1) },
        { ...line("inside"), ...counted(1, 1) },
        { ...line("two"), ...counted(1) },
        { ...line("dot"), ...counted(2) },
        { ...line("a"), ...cell },
        { ...line("b"), ...cell },
        {
          ...line(),
          end: "\x07",
          set: [
            [0x2416, 1],
            [0x2417, 1],
          ],
        },
      ],
    });
    expect(body).toBe(
      '<p class="center">* * *</p><ol type="1"><li>one<ol type="a"><li>inside</li></ol></li><li>two</li></ol><ul><li>dot</li></ul>' +
        "<table><tr><td><p>a</p></td><td><p>b</p></td></tr></table>",
    );
  });

  it("go on with the text at the end of a printed page", async () => {
    const lines = [{ ...line("one"), end: "\f" }, { ...line(), end: "\f" }, line("two")];
    expect(await bodyOfDoc({ lines })).toBe("<p>one</p><p>two</p>");
  });
});

describe("what hangs at the text of a DOC", () => {
  it("is a note without its own mark, a picture, and a box", async () => {
    const book = await openOffice(
      makeDoc({
        lines: [
          line(
            "sea",
            { note: [line("\x02\tdeep")] },
            { floating: PAGE },
            { floating: [line("box")] },
          ),
        ],
      }),
    );
    const body = bodyOf(await chapterOf(book));
    expect(body).toContain('<p class="note-title">1</p><p>deep</p>');
    expect(body).toContain('<div class="text-box"><p>box</p></div>');
    const [name = ""] = /(?<=data-picture=")[^"]+/.exec(body) ?? [];
    const picture = valueOf(await book.loadPicture(name), "the floating picture");
    expect(picture).toEqual({ bytes: PAGE, mediaType: "image/png" });
  });

  it("leaves out what the program of a field is called", async () => {
    const field = "\x13 PAGE \x13 DATE \x14x\x15 \x14seven\x15";
    expect(await bodyOfDoc({ lines: [line("page ", field)] })).toBe("<p>page seven</p>");
  });
});
