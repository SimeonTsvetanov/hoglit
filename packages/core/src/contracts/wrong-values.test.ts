// The check of a refusal can fail itself: otherwise the tables of wrong values in all modules would prove nothing.
import { defineRecord, filledTextField } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import * as z from "zod/mini";
import { assertRefused } from "./test/wrong-values.ts";

const WORD = defineRecord({
  name: "word",
  version: 1,
  fields: {
    text: filledTextField("text"),
    mute: z.string("no"),
    misnamed: filledTextField("other"),
  },
});
const GOOD = { id: "w", version: 1, text: "a", mute: "a", misnamed: "a" };

describe("assertRefused", () => {
  it("accepts a refusal that names the field", () => {
    expect(() => {
      assertRefused(WORD, { ...GOOD, text: "" }, "text");
    }).not.toThrow();
  });

  it.each([
    ["the record is good", GOOD, "text", '["text"], but is []'],
    ["another field is wrong too", { ...GOOD, text: "", mute: 1 }, "text", '["text","mute"]'],
    ["the sentence does not say what to do", { ...GOOD, mute: 1 }, "mute", "another form"],
    ["the sentence names another field", { ...GOOD, misnamed: "" }, "misnamed", "another form"],
  ])("throws when %s", (_what, record, path, problem) => {
    expect(() => {
      assertRefused(WORD, record, path);
    }).toThrow(problem);
  });
});
