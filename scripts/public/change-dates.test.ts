import { describe, expect, it } from "vitest";
import { lastChange, parseDates, renderDates, updateDates } from "./change-dates.ts";

const pages = (words: string): ReadonlyMap<string, string> =>
  new Map([["/en/", `<p class="a">${words}</p>`]]);
const FIRST = updateDates(pages("Hello there"), {}, "2027-01-01");

describe("the days of the last change", () => {
  it("keeps the day while the words are the same, whatever happens to the markup", () => {
    const restyled = new Map([["/en/", `<p class="b">\n  Hello there</p>`]]);
    expect(updateDates(restyled, FIRST, "2027-02-02")).toEqual(FIRST);
  });

  it("takes the new day when a word changes", () => {
    const dates = updateDates(pages("Hello here"), FIRST, "2027-02-02");
    expect(lastChange(dates, "/en/")).toBe("2027-02-02");
  });

  it("counts the words about a picture, which some readers hear, and not the data for machines", () => {
    const page = (alt: string, data: string): ReadonlyMap<string, string> =>
      new Map([["/en/", `<script type="a">{"x":"${data}"}</script><img src="a" alt="${alt}" />`]]);
    const first = updateDates(page("A green hat", "1"), {}, "2027-01-01");
    expect(updateDates(page("A green hat", "2"), first, "2027-02-02")).toEqual(first);
    expect(lastChange(updateDates(page("A red hat", "1"), first, "2027-02-02"), "/en/")).toBe(
      "2027-02-02",
    );
  });

  it("forgets a page that is gone", () => {
    expect(updateDates(new Map(), FIRST, "2027-02-02")).toEqual({});
  });

  it("reads what it wrote", () => {
    expect(parseDates(renderDates(FIRST))).toEqual(FIRST);
  });

  it.each(["soon", "2026-1-2", "2026-13-45", "2026-02-30"])(
    "leaves out a line that people broke with the day %s",
    (changedOn) => {
      const broken = { "/en/": { changedOn, fingerprint: "a" }, "/bg/": 1 };
      expect(parseDates(JSON.stringify(broken))).toEqual({});
    },
  );

  it("asks for the command when it does not know a page", () => {
    expect(() => lastChange({}, "/en/")).toThrow("knows no page /en/: run `pnpm public:write`");
  });
});
