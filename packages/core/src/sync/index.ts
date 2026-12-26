// The door of core.sync.
export { divideChanges, findChanges, GONE } from "./changes.ts";
export type { Change, HeldRecords, PieceLimits } from "./changes.ts";
export { JOIN_RULES, NOTHING_EARLIER } from "./join-rules.ts";
export type { Join, JoinRule, Meeting } from "./join-rule.ts";
export { keyOfChange, markOf } from "./marks.ts";
export type { Marks } from "./marks.ts";
export { coreSync } from "./module.ts";
