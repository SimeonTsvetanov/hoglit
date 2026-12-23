import { describe, expect, it } from "vitest";
import { renderBullets, renderList, renderRow, renderTable } from "./markdown.ts";

describe("a Markdown table", () => {
  it("has a line under its headings", () => {
    expect(renderTable(["Name", "Age"], [renderRow(["a", "1"])])).toBe(
      "| Name | Age |\n|---|---|\n| a | 1 |",
    );
  });

  it.each([
    {
      name: "the sign between cells, each time it stands there",
      cell: "a|b|c",
      row: "| a\\|b\\|c | d |",
    },
    { name: "a line break", cell: "a\nb\r\nc", row: "| a<br>b<br>c | d |" },
  ])("keeps a cell whole that holds $name", ({ cell, row }) => {
    expect(renderRow([cell, "d"])).toBe(row);
  });
});

describe("renderList", () => {
  it.each([
    { texts: [], expected: "—" },
    { texts: ["a"], expected: "`a`" },
    { texts: ["a", "b"], expected: "`a`, `b`" },
  ])("writes $texts as $expected", ({ texts, expected }) => {
    expect(renderList(texts)).toBe(expected);
  });
});

it("renderBullets writes one text on each line", () => {
  expect(renderBullets(["a", "b"])).toBe("- a\n- b");
});
