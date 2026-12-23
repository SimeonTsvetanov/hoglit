import { describe, expect, it } from "vitest";
import { applyChange, readChange } from "./change.ts";

const PATH = "app/src/looks.ts";
const LIST = "export const LOOKS = [\n  day,\n  night,\n];\n";

/** Reads a block for {@link PATH} from its lines. */
const change = (...lines: readonly string[]) =>
  readChange([`+++ ${PATH}`, ...lines, ""].join("\n"), "step 1");

describe("a block of diff", () => {
  it("adds a line at the place that the others show", () => {
    expect(applyChange(change("   day,", "+  dusk,"), LIST, PATH)).toBe(
      "export const LOOKS = [\n  day,\n  dusk,\n  night,\n];\n",
    );
  });

  it("replaces a line, also the first and the last one", () => {
    expect(applyChange(change("-one", "+two"), "one\n", PATH)).toBe("two\n");
    expect(applyChange(change("-];", "+] as const;"), LIST, PATH)).toMatch(/\n\] as const;\n$/);
  });

  it("takes a line out", () => {
    expect(applyChange(change("-  day,"), LIST, PATH)).toBe(
      "export const LOOKS = [\n  night,\n];\n",
    );
  });

  it("makes a new file when every line is new, and keeps its empty lines", () => {
    expect(applyChange(change("+one", "+", "+two"), undefined, PATH)).toBe("one\n\ntwo\n");
  });

  it("takes an empty line of the block for an empty line of the file", () => {
    expect(applyChange(change(" one", "", "+two"), "one\n\n", PATH)).toBe("one\n\ntwo\n");
  });

  it.each([
    ["that is not there", ["   dawn,", "+  dusk,"], LIST, "does not hold these lines"],
    ["that is only a part of a line", [" day,", "+  dusk,"], LIST, "does not hold these lines"],
    ["that is there twice", [" one", "+two"], "one\none\n", "more than once"],
    ["in a file that is gone", [" one", "+two"], undefined, "is not there"],
    ["over a file that is there", ["+one"], LIST, "is there already"],
  ])("refuses a place %s, with the file and the repair", (_, lines, text, problem) => {
    expect(() => applyChange(change(...lines), text, PATH)).toThrow(problem);
    expect(() => applyChange(change(...lines), text, PATH)).toThrow(PATH);
  });

  it("refuses a block without its file, and a line without its sign", () => {
    for (const code of ["+one\n", "+++ a.ts and more\n+one\n"]) {
      expect(() => readChange(code, "step 1")).toThrow("step 1: a block of diff begins with");
    }
    expect(() => change("one")).toThrow('step 1: the line "one" begins with none of');
  });
});
