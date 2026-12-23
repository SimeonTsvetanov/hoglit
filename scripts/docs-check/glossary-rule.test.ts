import { describe, expect, it } from "vitest";
import { findFailures, NOTES } from "./test/made-up-documentation.ts";

describe("names in the glossary", () => {
  it("refuses a module and an event that the glossary does not have", () => {
    expect(
      findFailures({ "docs/GLOSSARY.md": "The words notes and core.notes are not in code form." }),
    ).toEqual([
      `FAIL  names in the glossary — ${NOTES}/module.ts names core.notes, which docs/GLOSSARY.md does not explain. Add ` +
        "its line there, in the words of the reader, or use the name it has there.",
      expect.stringContaining("names note.changed, which"),
    ]);
  });
});
