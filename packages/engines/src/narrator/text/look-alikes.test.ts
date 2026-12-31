// Latin letters among Bulgarian ones.
import { expect, it } from "vitest";
import { replaceLookAlikes } from "./look-alikes.ts";

it.each([
  ["кoлa", "кола"],
  ["П\u00f2", "По\u0300"],
  ["Mира", "Mира"],
  ["a house", "a house"],
])("writes %j as %j", (text, written) => {
  expect(replaceLookAlikes(text)).toBe(written);
});
