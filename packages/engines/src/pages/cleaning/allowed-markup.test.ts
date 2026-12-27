import { describe, expect, it } from "vitest";
import { isAllowedAttribute, judgeElement } from "./allowed-markup.ts";

const HTML = "http://www.w3.org/1999/xhtml";
const SVG = "http://www.w3.org/2000/svg";
const MATH = "http://www.w3.org/1998/Math/MathML";

const element = (localName: string, namespaceURI: string | null = HTML) => ({
  localName,
  namespaceURI,
});

describe("judgeElement", () => {
  it.each([
    ["p", HTML, "keep"],
    ["linearGradient", SVG, "keep"],
    ["foreignObject", SVG, "keep"], // a text inside a drawing
    ["mfrac", MATH, "keep"],
    ["title", SVG, "keep"], // the name of a drawing; in a text it is the name of the page
    ["title", HTML, "drop"],
    ["script", HTML, "drop"],
    ["script", SVG, "drop"],
    ["form", HTML, "unwrap"], // never another verdict: its fields can take the place of the names that are asked for here
    ["object", HTML, "unwrap"], // what stands in it is there for a reader who cannot see the object
    ["use", SVG, "unwrap"],
    ["p", SVG, "unwrap"], // because it is no paragraph there
    ["p", null, "unwrap"],
  ] as const)("decides about <%s> of %s: %s", (localName, namespace, verdict) => {
    expect(judgeElement(element(localName, namespace))).toBe(verdict);
  });
});

describe("isAllowedAttribute", () => {
  it.each([
    [element("p"), "class", "a"],
    [element("img"), "data-picture", "p-3_a"],
    [element("image", SVG), "data-picture", "p3"],
    [element("a"), "data-link", "3-1m_2x"],
    [element("img"), "alt", "Sofia (1914) \\ a street"], // a text, although it looks like a style
    [element("rect", SVG), "fill", "url(#sky)"],
    [element("mo", MATH), "open", "("],
    [element("table"), "border", ""],
    [element("table"), "border", "1"],
    [element("table"), "border", "2px"],
    [element("table"), "cellspacing", "0"],
  ])("keeps on %o the attribute %s=%s", (owner, name, value) => {
    expect(isAllowedAttribute(owner, { name, value })).toBe(true);
  });

  it.each([
    [element("p"), "onclick", "x()"],
    [element("p"), "style", "color: red"], // read before, and set again by script
    [element("a"), "href", "#note"],
    [element("img"), "src", "p.png"],
    [element("img"), "name", "body"],
    [element("img"), "data-picture", "../p"],
    [element("img"), "data-picture", "p/../x"],
    [element("p"), "data-picture", "p3"],
    [element("a"), "data-link", "https://hostile.invalid"],
    [element("a"), "data-link", "#note"],
    [element("p"), "data-link", "3"],
    [element("a", SVG), "data-link", "3"],
    [element("rect", SVG), "fill", "url(https://hostile.invalid)"],
    [element("rect", SVG), "fill", "color-mix(in srgb,".repeat(30)],
    [element("p"), "viewBox", "0 0 1 1"],
    [element("table"), "border", "100"],
    [element("table"), "cellspacing", "100"],
    [element("table"), "border", "+2000"],
    [element("table"), "border", " 2000"],
    [element("rect", null), "x", "1"],
  ])("takes from %o the attribute %s=%s", (owner, name, value) => {
    expect(isAllowedAttribute(owner, { name, value })).toBe(false);
  });
});
