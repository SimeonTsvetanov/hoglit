// Every number keeps the kit, and the kit catches one that does not.
import { METRICS, type Metric } from "@app/core/metrics";
import { describe, expect, it } from "vitest";
import { defineMetric } from "./metric.ts";
import { METRIC_KIT } from "./test/metric-kit.ts";

describe.each(METRICS)("$id", (metric) => {
  it.each(METRIC_KIT)("$promise", async ({ run }) => {
    await expect(run(metric)).resolves.toBeUndefined();
  });
});

describe("the kit of a number", () => {
  const broken: readonly (readonly [fault: string, metric: Metric])[] = [
    [
      "depends on the order",
      defineMetric({
        id: "test.first",
        unit: "words",
        calculate: ({ sessions }) => sessions[0]?.words ?? 0,
      }),
    ],
    [
      "divides by nothing",
      defineMetric({
        id: "test.average",
        unit: "words",
        calculate: ({ sessions }) =>
          sessions.reduce((sum, { words }) => sum + words, 0) / sessions.length,
      }),
    ],
  ];

  it.each(broken)("catches one that %s", async (_fault, metric) => {
    const runs = await Promise.allSettled(METRIC_KIT.map(({ run }) => run(metric)));
    expect(runs.some(({ status }) => status === "rejected")).toBe(true);
  });
});

it("has every number under a name of its own", () => {
  expect(new Set(METRICS.map(({ id }) => id)).size).toBe(METRICS.length);
});
