// What goes together of the wishes of a reader.
import { expect, it } from "vitest";
import { FIRST_CHOICE, settleChoice } from "./choice.ts";

it("takes the first format that a book can have when the wished one is none for it", () => {
  const wanted = { target: "docx", repairFor: "small" } as const;
  expect(settleChoice(wanted, ["epub", "kepub", "cbz"])).toEqual({
    target: "epub",
    repairFor: "small",
  });
  expect(settleChoice(wanted, ["epub", "docx"])).toEqual(wanted);
});

it("repairs nothing for a format without pictures", () => {
  expect(
    settleChoice({ ...FIRST_CHOICE, target: "txt" }, ["epub", "txt"]).repairFor,
  ).toBeUndefined();
});
