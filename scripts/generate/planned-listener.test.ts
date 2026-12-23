import { describe, expect, it } from "vitest";
import { readListener } from "./planned-listener.ts";

describe("readListener", () => {
  it("reads an event without a mark", () => {
    expect(readListener("note.changed")).toEqual({ event: "note.changed", fromWave: undefined });
  });

  it("reads the wave of a mark as a number", () => {
    expect(readListener("note.changed from wave 3")).toEqual({
      event: "note.changed",
      fromWave: 3,
    });
  });
});
