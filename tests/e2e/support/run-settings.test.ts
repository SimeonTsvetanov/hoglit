import { describe, expect, it } from "vitest";
import { BROWSERS, readRunSettings } from "./run-settings.ts";

describe("readRunSettings", () => {
  it("takes the usual ports and Chromium when nothing is chosen", () => {
    const { browsers, testPages, shippedApp } = readRunSettings({});
    expect(browsers).toEqual(["chromium"]);
    expect([testPages.port, shippedApp.port]).toEqual([4290, 4291]);
    expect(shippedApp.address).toBe("http://localhost:4291");
  });

  it("takes every browser on CI, so that none is forgotten there", () => {
    expect(readRunSettings({ CI: "true" }).browsers).toEqual(BROWSERS);
  });

  it("takes the chosen browsers, on CI too", () => {
    const chosen = { CI: "true", E2E_BROWSERS: "webkit, chromium" };
    expect(readRunSettings(chosen).browsers).toEqual(["chromium", "webkit"]);
  });

  it("gives two runs no port and no folder in common", () => {
    const takenBy = (port: string) => {
      const { testPages, shippedApp, results } = readRunSettings({ E2E_PORT: port });
      const folders = [testPages.folder, shippedApp.folder, results];
      return [testPages.port, shippedApp.port, ...folders];
    };
    const both = [...takenBy("4290"), ...takenBy("4390")];
    expect(new Set(both).size).toBe(both.length);
  });

  it.each(["", "abc", "4290.5", "1023", "65535"])('refuses the port "%s"', (port) => {
    expect(() => readRunSettings({ E2E_PORT: port })).toThrow(
      `E2E_PORT is "${port}". Give a whole number from 1024 to 65534`,
    );
  });

  it.each([1024, 65_534])("takes the port %i", (port) => {
    expect(readRunSettings({ E2E_PORT: String(port) }).testPages.port).toBe(port);
  });

  it.each([
    ["4190", "4190"],
    ["4189", "4190"],
    ["5999", "6000"],
  ])("refuses the port %s, because not every browser opens %s", (port, blocked) => {
    expect(() => readRunSettings({ E2E_PORT: port })).toThrow(
      `not every browser opens a page at port ${blocked}`,
    );
  });

  it("checks the lines of speed, or measures at the chosen speed", () => {
    expect(readRunSettings({}).slowed).toBeUndefined();
    expect(readRunSettings({ E2E_SLOWED: "4" }).slowed).toBe(4);
  });

  it.each(["", "fast", "0.5"])('refuses to be slowed "%s" times', (times) => {
    expect(() => readRunSettings({ E2E_SLOWED: times })).toThrow(
      `E2E_SLOWED is "${times}". Give a number from 1`,
    );
  });

  it.each(["", "safari", "firefox safari", "firefox firefox"])(
    'refuses the browsers "%s"',
    (names) => {
      expect(() => readRunSettings({ E2E_BROWSERS: names })).toThrow(
        `E2E_BROWSERS is "${names}". Name one or more of chromium, firefox, webkit`,
      );
    },
  );
});
