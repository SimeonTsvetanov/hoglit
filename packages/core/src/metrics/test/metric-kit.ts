// What every number has to keep. metric-kit.test.ts holds each entry of METRICS to it, so a new one is asked by itself.
import type { Metric, ReadingRecords } from "@app/core/metrics";
import * as fc from "fast-check";
import type { KitCheck } from "../../contracts/index.ts";
import { anyRecords, recordsWith } from "./made-up-records.ts";

/** Every list in another order. Nothing else is different. */
function shuffled(records: ReadingRecords): fc.Arbitrary<ReadingRecords> {
  const mix = <Entry>(list: readonly Entry[]) =>
    fc.shuffledSubarray([...list], { minLength: list.length });
  return fc
    .record({
      sessions: mix(records.sessions),
      facts: mix(records.facts),
      books: mix(records.books),
      editions: mix(records.editions),
      places: mix(records.places),
    })
    .map((lists) => ({ ...records, ...lists }));
}

/** Fails when two orders of the same records give two numbers. */
async function checkOrder({ id, calculate }: Metric): Promise<void> {
  const twice = anyRecords.chain((records) => fc.tuple(fc.constant(records), shuffled(records)));
  await fc.assert(
    fc.property(twice, ([records, mixed]) => {
      const [one, other] = [calculate(records), calculate(mixed)];
      if (one === other) return;
      throw new Error(`${id} gives ${String(one)}, and in another order ${String(other)}.`);
    }),
  );
}

/** Fails on a number that no screen could write. */
async function checkSize({ id, calculate }: Metric): Promise<void> {
  await fc.assert(
    fc.property(anyRecords, (records) => {
      const number = calculate(records);
      if (number === undefined || (number >= 0 && Number.isFinite(number))) return;
      throw new Error(`${id} gives ${String(number)}.`);
    }),
  );
}

function checkBeginning({ id, unit, calculate }: Metric): Promise<void> {
  const number = calculate(recordsWith({ books: [], editions: [], places: [] }));
  const beginning = unit === "level" ? 1 : 0;
  return number === undefined || number === beginning
    ? Promise.resolve()
    : Promise.reject(new Error(`${id} gives ${String(number)} to a new reader.`));
}

/** The kit of a number. */
export const METRIC_KIT: readonly KitCheck<Metric>[] = [
  { promise: "gives the same number for the same records, in whatever order", run: checkOrder },
  { promise: "gives a number that can be shown, never an endless one", run: checkSize },
  { promise: "says 0 or nothing about a reader who has not read yet", run: checkBeginning },
];
