// Reads how the lists of a DOC count. There are plans, each with one depth or nine, and lists that count by a plan.
import type { Bytes } from "@app/core/contracts";
import { u16, u32, u8 } from "@app/engines/books";
import type { CountedLevel, CountedList } from "../count-lists.ts";
import type { DocMap } from "./doc-map.ts";
import { text16 } from "./numbers.ts";

const [PLAN, LIST, LEVEL] = [28, 16, 28];
const DEPTHS = 9;

/** Reads the lists, by the number that a paragraph names, from "1" on. */
export function readDocLists(tables: Bytes, map: DocMap): ReadonlyMap<string, CountedList> {
  const plans = readPlans(tables, map.region("listPlans"));
  const { from, length } = map.region("lists");
  if (length === 0) return new Map();
  const room = Math.floor(Math.min(length, tables.length - from) / LIST);
  const count = Math.min(u32(tables, from), Math.max(0, room));
  return new Map(
    Array.from({ length: count }, (_, number) => {
      const plan = u32(tables, from + 4 + number * LIST);
      const levels = plans.get(plan) ?? new Map<number, CountedLevel>();
      // A list may begin again in the middle of its plan. That is rare, and it goes on counting here.
      return [String(number + 1), { plan: String(plan), beginsAt: new Set<number>(), levels }];
    }),
  );
}

type Levels = ReadonlyMap<number, CountedLevel>;

/** The plans stand in the region, and their depths behind it, one after another for all plans. */
function readPlans(
  tables: Bytes,
  { from, length }: { readonly from: number; readonly length: number },
): ReadonlyMap<number, Levels> {
  const plans = new Map<number, Levels>();
  if (length === 0) return plans;
  const count = Math.min(u16(tables, from), Math.floor(length / PLAN));
  let at = from + length;
  for (let number = 0; number < count; number += 1) {
    const plan = from + 2 + number * PLAN;
    const hasOne = (u8(tables, plan + 26) & 1) === 1;
    const levels = new Map<number, CountedLevel>();
    for (let depth = 0; depth < (hasOne ? 1 : DEPTHS); depth += 1) {
      const textAt = at + LEVEL + u8(tables, at + 24) + u8(tables, at + 25);
      const letters = u16(tables, textAt);
      levels.set(depth, readLevel(tables, at, text16(tables, textAt + 2, letters)));
      at = textAt + 2 + letters * 2;
    }
    plans.set(u32(tables, plan), levels);
  }
  return plans;
}

/** How a depth counts, by the number of Word. Whatever is not here counts with digits. */
const FORMATS: ReadonlyMap<number, string> = new Map([
  [1, "upperRoman"],
  [2, "lowerRoman"],
  [3, "upperLetter"],
  [4, "lowerLetter"],
  [23, "bullet"],
  [255, "none"],
]);

function readLevel(tables: Bytes, at: number, text: string): CountedLevel {
  return {
    start: u32(tables, at),
    format: FORMATS.get(u8(tables, at + 4)) ?? "decimal",
    // A letter below 9 stands for the number of that depth.
    pattern: Array.from(text, (letter) => {
      const depth = letter.charCodeAt(0);
      return depth < DEPTHS ? `%${String(depth + 1)}` : letter;
    }).join(""),
  };
}
