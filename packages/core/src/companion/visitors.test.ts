// Who comes to see the hedgehog, and when.
import { describe, expect, it } from "vitest";
import released from "./released-visitors.json" with { type: "json" };
import { stepsUntilVisitor, visitorNow, VISITORS, visitorsUpTo } from "./visitors.ts";

describe("the visitors", () => {
  it("keep the released list whole: another one would change who has been here", () => {
    expect(VISITORS).toEqual(released);
    expect(new Set(VISITORS).size).toBe(VISITORS.length);
  });

  it("come with every fifth step and stay until the next one", () => {
    expect([0, 4, 5, 6, 9, 10].map(visitorNow)).toEqual([
      undefined,
      undefined,
      "white-rabbit",
      undefined,
      undefined,
      "fox",
    ]);
    expect([0, 1, 4, 5].map(stepsUntilVisitor)).toEqual([5, 4, 1, 5]);
  });

  it("come each once before anybody comes again, and then in another order", () => {
    const [first, second] = [visitorsUpTo(60), visitorsUpTo(120).slice(12)];
    expect(first).toEqual(VISITORS);
    expect(second.toSorted()).toEqual(VISITORS.toSorted());
    expect(second).not.toEqual(first);
  });

  it("are the same whether one asks for all or for the one who is here", () => {
    for (let steps = 5; steps <= 200; steps += 5) {
      expect(visitorsUpTo(steps).at(-1)).toBe(visitorNow(steps));
    }
  });
});
