// The pace of a voice, which nobody tells the app.
import { describe, expect, it } from "vitest";
import { VoicePace } from "./voice-pace.ts";

describe("the pace of a voice", () => {
  it("begins with a guess that knows the speed", () => {
    expect(new VoicePace(2).msFor(100)).toBeCloseTo(new VoicePace(1).msFor(100) / 2);
  });

  it("comes near to what was heard, sentence by sentence", () => {
    const pace = new VoicePace(1);
    for (let said = 0; said < 20; said += 1) pace.learn("a".repeat(50), 50 * 40);
    expect(pace.msFor(100)).toBeCloseTo(4000, -1);
  });

  it("learns nothing from a word or two, or from a clock that was set back", () => {
    const pace = new VoicePace(1);
    const before = pace.msFor(10);
    pace.learn("“Well!”", 5000);
    pace.learn("a".repeat(50), -10);
    expect(pace.msFor(10)).toBe(before);
  });
});
