import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { ZpEncoder } from "../test/zp-encoder.ts";
import { ZpDecoder } from "./zp-decoder.ts";

/** A question: its kind, or -1 and -2 for one that nobody can foresee, in a list and in a picture. And the answer. */
const question = fc.tuple(fc.integer({ min: -2, max: 3 }), fc.integer({ min: 0, max: 9 }));
/** Most answers are 0, as in a real file. */
const answerOf = (number: number): number => (number === 9 ? 1 : 0);
const EIGHTHS = new Map([
  [-1, 4],
  [-2, 3],
]);

describe("ZpDecoder", () => {
  it("reads every row of answers as it was packed", async () => {
    await fc.assert(
      fc.property(fc.array(question, { maxLength: 400 }), (questions) => {
        const encoder = new ZpEncoder();
        const states = new Uint8Array(4);
        for (const [kind, number] of questions) {
          if (kind < 0) encoder.encodeEvenly(answerOf(number), EIGHTHS.get(kind));
          else encoder.encode(states, kind, answerOf(number));
        }
        const decoder = new ZpDecoder(encoder.finish());
        const learned = new Uint8Array(4);
        const answers = questions.map(([kind]) =>
          kind < 0 ? decoder.decideEvenly(EIGHTHS.get(kind)) : decoder.decide(learned, kind),
        );
        expect(answers).toEqual(questions.map(([, number]) => answerOf(number)));
        expect(learned).toEqual(states);
        expect(decoder.isLost).toBe(false);
      }),
    );
  });

  it("learns: a thousand equal answers take a few bytes", () => {
    const encoder = new ZpEncoder();
    const states = new Uint8Array(1);
    for (let at = 0; at < 1000; at += 1) encoder.encode(states, 0, 1);
    expect(encoder.finish().length).toBeLessThan(8);
  });

  it("says when it reads far behind the end", () => {
    const decoder = new ZpDecoder(new Uint8Array());
    for (let at = 0; at < 1000; at += 1) decoder.decideEvenly();
    expect(decoder.isLost).toBe(true);
  });
});
