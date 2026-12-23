import { defineFact, defineRecord } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import * as z from "zod/mini";
import { renderData } from "./data-document.ts";
import { buildLending, buildText } from "./test/made-up-modules.ts";

const LOAN = {
  exportName: "LOAN",
  kind: defineRecord({
    name: "loan",
    version: 2,
    fields: { friend: z.string().check(z.minLength(1)), days: z.optional(z.number()) },
  }),
};
const BACK = { exportName: "BACK", kind: defineFact({ name: "back", version: 1, fields: {} }) };

describe("docs/DATA.md", () => {
  const document = renderData([buildLending([LOAN, BACK])]);

  it("describes a kind with its owner, its version and its fields", () => {
    expect(document).toContain(
      "## `loan`\n\n`LOAN` of `feature.lending`, version 2 · a record: only the latest state is kept\n\n" +
        "| Field | Present | Form |\n|---|---|---|\n" +
        '| `friend` | always | `{"type":"string","minLength":1}` |\n' +
        '| `days` | may be missing | `{"type":"number"}` |',
    );
  });

  it("tells a fact from a record, and shows a kind without fields of its own", () => {
    expect(document).toContain(
      "`BACK` of `feature.lending`, version 1 · a fact: every one is kept",
    );
    expect(document).toContain("| — | — | — |");
  });

  it("does not say that a nested object refuses the fields of a newer version", () => {
    const fields = { from: z.object({ page: z.number() }) };
    const kind = defineRecord({ name: "extract", version: 1, fields });

    expect(renderData([buildLending([{ exportName: "EXTRACT", kind }])])).toContain(
      '{"type":"object","properties":{"page":{"type":"number"}},"required":["page"]}',
    );
  });

  it("shows the form of a field that contains itself, and says when only the code knows the form", () => {
    const Shelf = z.object({
      get shelves() {
        return z.array(Shelf);
      },
    });
    const fields = { shelf: Shelf, check: z.custom<string>(() => true) };
    const kind = defineRecord({ name: "wall", version: 1, fields });
    const [, reference = "", form] =
      /`shelf` \| always \| `\{"\$ref":"([^"]+)"\}` \|\n\| `check` \| always \| `\{\}` \|\n\n(.+)/.exec(
        renderData([buildLending([{ exportName: "WALL", kind }])]),
      ) ?? [];

    expect(form).toBe(
      `\`${reference}\` is \`{"type":"object","properties":{"shelves":{"type":"array","items":{"$ref":"${reference}"}}},` +
        '"required":["shelves"]}`',
    );
  });

  it("orders the kinds by name, whoever owns them and in whatever order they are found", () => {
    const wall = { exportName: "WALL", kind: defineFact({ name: "wall", version: 1, fields: {} }) };
    const modules = [buildText([wall, BACK]), buildLending([LOAN])];
    const ordered = renderData(modules);

    expect(ordered.match(/^## .*$/gm)).toEqual(["## `back`", "## `loan`", "## `wall`"]);
    expect(renderData(modules.toReversed())).toBe(ordered);
  });

  const OLD_LOAN = { ...LOAN, exportName: "OLD_LOAN" };
  it.each([
    {
      name: "of two modules",
      modules: [buildText([BACK, LOAN]), buildLending([LOAN])],
      message: 'LOAN of core.text and LOAN of feature.lending are both named "loan": rename one',
    },
    {
      name: "of one module",
      modules: [buildLending([BACK, LOAN, OLD_LOAN])],
      message: 'LOAN of feature.lending and OLD_LOAN of feature.lending are both named "loan"',
    },
  ])("refuses two kinds $name with one name: their records share their keys", (example) => {
    expect(() => renderData(example.modules)).toThrow(example.message);
  });
});
