import * as fc from "fast-check";
import { expect, it } from "vitest";
import { nameLink, readLinkName } from "./link-names.ts";

it("leads back to the chapter and the id, whatever characters the id has", async () => {
  // Replay a failure with fc.assert(property, { seed, path, endOnFailure: true }) from its message.
  await fc.assert(
    fc.property(fc.nat(9999), fc.string({ unit: "binary" }), (chapter, id) => {
      const name = nameLink({ chapter, id });
      expect(name).toMatch(/^[\w-]+$/);
      expect(readLinkName(name)).toEqual({ chapter, id });
    }),
  );
});

it.each([
  ...["", "one", "-1", "1-", "1-a__b", "1-A", "1 "],
  ...["007", "0-01m", "0-zzzzz"], // which could be read, but are never written
])("does not know the name %j", (name) => {
  expect(readLinkName(name)).toBeUndefined();
});
