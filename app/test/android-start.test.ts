// The start of the Android app has colours of its own files, because it is shown before there is a page. They are those of the looks.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path: string): string =>
  readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");

const RESOURCES = "android/app/src/main/res";

describe("the start of the Android app", () => {
  it.each(["glass", "dusk"])("begins in the colour of the look %s", (look) => {
    const [, ofPage] =
      /--look-bar: (#\w{6})/.exec(read(`app/src/shell/look/looks/${look}.css`)) ?? [];
    const colours = read(`${RESOURCES}/values/styles.xml`);
    const [, ofAndroid] = new RegExp(`name="look_${look}">(#\\w{6})<`).exec(colours) ?? [];
    expect(ofPage).toBeDefined();
    expect(ofAndroid?.toLowerCase()).toBe(ofPage?.toLowerCase());
  });

  it("knows the look of the day and that of the evening before the app was ever open", () => {
    expect(read(`${RESOURCES}/values/styles.xml`)).toContain(
      '<color name="first_colour">@color/look_glass</color>',
    );
    expect(read(`${RESOURCES}/values-night/colours.xml`)).toContain(
      '<color name="first_colour">@color/look_dusk</color>',
    );
  });
});
