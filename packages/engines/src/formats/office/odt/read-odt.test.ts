import { describe, expect, it } from "vitest";
import { bodyOfOdt } from "../test/open-office.ts";

const style = (name: string, family: string, inside: string, parent = ""): string =>
  `<style:style style:name="${name}" style:family="${family}" style:parent-style-name="${parent}">${inside}</style:style>`;
const letters = (attributes: string): string => `<style:text-properties ${attributes}/>`;
const numbers = (name: string, format: string): string =>
  `<text:list-style style:name="${name}"><text:list-level-style-number text:level="1" style:num-format="${format}"/>` +
  `<text:list-level-style-number text:level="2" style:num-format="${format}"/></text:list-style>`;
const item = (content: string): string => `<text:list-item>${content}</text:list-item>`;
const p = (text: string): string => `<text:p>${text}</text:p>`;

describe("a paragraph of an ODT", () => {
  const automatic =
    style("T1", "text", letters('fo:font-weight="bold"')) +
    style("T2", "text", letters('fo:font-weight="normal" fo:font-style="italic"')) +
    style("T3", "text", letters('style:text-position="super 58%"')) +
    style("P1", "paragraph", '<style:paragraph-properties fo:text-align="center"/>') +
    style("P2", "paragraph", "", "Quotations") +
    style("P3", "paragraph", letters('text:display="none"'));
  const span = (name: string, text: string): string =>
    `<text:span text:style-name="${name}">${text}</text:span>`;

  it.each([
    [
      "looks inside one another",
      p(`a${span("T1", `b${span("T2", "c")}`)}`),
      "<p>a<b>b</b><i>c</i></p>",
    ],
    ["letters above the line", p(`a${span("T3", "2")}`), "<p>a<sup>2</sup></p>"],
    ["one space of many", p("a  \n  b"), "<p>a b</p>"],
    ["the spaces that somebody wanted", p("a<text:s/>b<text:line-break/>c"), "<p>a b<br>c</p>"],
    ["its place", '<text:p text:style-name="P1">a</text:p>', '<p class="center">a</p>'],
    [
      "what its style is based on",
      '<text:p text:style-name="P2">a</text:p>',
      '<p class="cite">a</p>',
    ],
    ["nothing that is hidden", `<text:p text:style-name="P3">a</text:p>${p("b")}`, "<p>b</p>"],
    [
      "no remark, and nothing that was taken out",
      `<text:tracked-changes>${p("x")}</text:tracked-changes>${p("a<office:annotation><text:p>y</text:p></office:annotation>b")}`,
      "<p>ab</p>",
    ],
    ["the text of a section", `<text:section>${p("a")}</text:section>`, "<p>a</p>"],
  ])("keeps %s", async (_, text, expected) => {
    expect(await bodyOfOdt({ text, automatic })).toBe(expected);
  });
});

describe("the lists of an ODT", () => {
  const automatic = numbers("L1", "1") + numbers("L2", "a");

  it("become lists in one another", async () => {
    const text = `<text:list text:style-name="L1">${item(`${p("a")}<text:list>${item(p("b"))}</text:list>`)}${item(p("c"))}</text:list>`;
    expect(await bodyOfOdt({ text, automatic })).toBe(
      '<ol type="1"><li>a<ol type="1"><li>b</li></ol></li><li>c</li></ol>',
    );
  });

  it("are one list again when a deeper one of another style has cut them", async () => {
    const text =
      `<text:list xml:id="x" text:style-name="L1">${item(p("a"))}</text:list>` +
      `<text:list text:style-name="L2">${item(`<text:list>${item(p("b"))}</text:list>`)}</text:list>` +
      `<text:list text:continue-list="x" text:style-name="L1">${item(p("c"))}</text:list>`;
    expect(await bodyOfOdt({ text, automatic })).toBe(
      '<ol type="1"><li>a<ol type="a"><li>b</li></ol></li><li>c</li></ol>',
    );
  });

  it("leave a heading that stands in one a heading", async () => {
    const text = `<text:list>${item('<text:h text:outline-level="1">One</text:h>')}</text:list>${p("a")}`;
    expect(await bodyOfOdt({ text })).toContain("One</h2><p>a</p>");
  });
});

it("keeps a text that stands in a box, behind its paragraph", async () => {
  const text = `<text:p>a<draw:frame><draw:text-box>${p("b")}</draw:text-box></draw:frame></text:p>`;
  expect(await bodyOfOdt({ text })).toBe('<p>a</p><div class="text-box"><p>b</p></div>');
});
