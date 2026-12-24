import { APP_LANGUAGES } from "@app/core/contracts";
import { describe, expect, it } from "vitest";
import { VERSIONS } from "./versions.ts";

describe("the versions that the app tells of", () => {
  it("stand from the newest to the oldest, each number once", () => {
    const numbers = VERSIONS.map(({ number }) => number);
    const sorted = [...new Set(numbers)].sort((one, other) =>
      other.localeCompare(one, "en", { numeric: true }),
    );
    expect(numbers).toEqual(sorted);
    const days = VERSIONS.map(({ day }) => day);
    expect(days).toEqual(days.toSorted().reverse());
  });

  it.each(VERSIONS)("$number has a real day and as many lines in every language", (version) => {
    expect(version.number).toMatch(/^\d+\.\d+$/);
    expect(new Date(`${version.day}T00:00:00Z`).toISOString()).toContain(version.day);
    const lines = APP_LANGUAGES.map((language) => version.news[language].length);
    expect(new Set(lines).size).toBe(1);
    expect(lines[0]).toBeGreaterThan(0);
    expect(lines[0]).toBeLessThanOrEqual(5);
  });
});
