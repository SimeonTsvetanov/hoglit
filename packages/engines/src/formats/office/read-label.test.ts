import { expect, it } from "vitest";
import { type LineNumber, readLabel } from "./read-label.ts";

it.each<[string, LineNumber | undefined, string]>([
  ["\u2022", undefined, "dot 1"],
  ["12.", undefined, "1 12"],
  ["b)", undefined, "a 2"],
  ["C.", undefined, "A 3"],
  ["c.", { type: "a", number: 2 }, "a 3"],
  ["i.", undefined, "i 1"],
  ["i.", { type: "a", number: 8 }, "a 9"],
  ["v.", { type: "i", number: 4 }, "i 5"],
  ["xiv.", undefined, "i 14"],
  ["IX)", undefined, "I 9"],
  ["Article 1.", undefined, "none"],
  ["1.2", undefined, "none"],
  ["Iv.", undefined, "none"],
  ["no.", undefined, "none"],
])("reads the label %s", (label, before, expected) => {
  const found = readLabel(label, before);
  const written = found && `${found.type ?? "dot"} ${String(found.number)}`;
  expect(written ?? "none").toBe(expected);
});
