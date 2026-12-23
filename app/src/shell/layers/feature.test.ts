import { describe, expect, it } from "vitest";
import { isScreenName } from "./feature.ts";

describe("isScreenName", () => {
  it.each(["main.shelf", "companion.room", "full.reader", "sheet.first-run", "main.V2"])(
    "accepts %s",
    (name) => {
      expect(isScreenName(name)).toBe(true);
    },
  );

  it.each([
    "",
    "main",
    "main.",
    "app.opening",
    "domain.a",
    "main.a/b",
    "main.a:7",
    "main.рафт",
    "main.v2_a",
    "Main.a",
  ])('refuses "%s"', (text) => {
    expect(isScreenName(text)).toBe(false);
  });
});
