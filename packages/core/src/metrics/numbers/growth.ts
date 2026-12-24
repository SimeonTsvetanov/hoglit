// What reading has earned, as `core.companion` counts it.
import { growthOf, levelOf, unitsOf } from "../../companion/index.ts";
import { defineMetric } from "../metric.ts";
import type { ReadingRecords } from "../records.ts";

const growthIn = ({ sessions, earlierGrowth }: ReadingRecords) => growthOf(sessions, earlierGrowth);

/** Growth units, with those of deleted sessions. */
export const growthUnits = defineMetric({
  id: "growth.units",
  unit: "units",
  calculate: (records) => unitsOf(growthIn(records)),
});

/** The level that the growth is worth, 1 to 100. The highest one ever reached is stored from wave 4 on, and then shown. */
export const growthLevel = defineMetric({
  id: "growth.level",
  unit: "level",
  calculate: (records) => levelOf(growthIn(records)),
});
