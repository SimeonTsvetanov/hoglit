// The values of a look as its file has them, so that no test writes one down a second time.
import { readFileSync } from "node:fs";
import type { Look } from "../../../app/src/shell/look/index.ts";

const LOOK_FILES = new URL("../../../app/src/shell/look/looks/", import.meta.url);

/**
 * Returns one value of a look, such as `#3c174a`.
 *
 * @param name - With its dashes: `--look-bar`.
 * @throws An error when the look does not set it.
 */
export function readLookValue(look: Look, name: string): string {
  const file = readFileSync(new URL(`${look}.css`, LOOK_FILES), "utf8");
  const [, value] = new RegExp(`${name}:([^;]+);`).exec(file) ?? [];
  if (value === undefined) {
    throw new Error(`${look}.css does not set ${name}. Correct the name in the test.`);
  }
  return value.trim();
}
