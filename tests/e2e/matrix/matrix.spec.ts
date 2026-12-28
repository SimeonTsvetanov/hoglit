// The screen matrix: every screen of every module, in every language, look and window (docs/PLAN.md §8).
// A new screen joins by its line in the `slots` of its module, a new look by its line in LOOKS. Nothing is added here.
import { APP_LANGUAGES } from "@app/core/contracts";
import { MODULES } from "../../../app/src/modules.ts";
import { listScreens } from "../../../app/src/shell/layers/index.ts";
import { type Look, LOOKS } from "../../../app/src/shell/look/index.ts";
import { AT_NIGHT, CHROMIUM_ALONE } from "../support/run-settings.ts";
import { expect, test } from "../support/test.ts";
import { TEST_WINDOWS, type TestWindow } from "../support/windows.ts";
import { openScreen, setTextSize, SMALLEST_WINDOW } from "./open-screen.ts";
import { runChecks } from "./run-checks.ts";
import { BEHAVIOUR_CHECKS, DRAWING_CHECKS, loadBrowserChecks } from "./screen-checks.ts";

/** In per cent: the usual size, and the first larger one that Android offers. */
const TEXT_SIZES = [100, 115];
/** WCAG 1.4.4: text can be made twice as large. The smallest window has the least room for it. */
const LARGEST_TEXT = 200;

/** In milliseconds. A screen is looked at piece by piece: the growth trail with its 100 levels takes 20 seconds, on a busy machine 35. */
const TIME_FOR_LONGEST_SCREEN = 90_000;
test.describe.configure({ timeout: TIME_FOR_LONGEST_SCREEN });

const textSizesIn = (window: TestWindow): readonly number[] =>
  window === SMALLEST_WINDOW ? [...TEXT_SIZES, LARGEST_TEXT] : TEXT_SIZES;

/**
 * Where every browser looks at every look: the least room, two pages with a hinge between them, the most room. In the
 * other windows Firefox and WebKit see only Glass, the first of LOOKS. Another look moves nothing, so there it can only
 * be too pale, and that Chromium measures everywhere. What this saves: docs/COSTS.md, "The minutes of GitHub".
 */
const WINDOWS_FOR_EVERY_LOOK: ReadonlySet<string> = new Set([
  "smallest phone",
  "open Fold",
  "monitor",
]);
/** The language in which every browser sees all of that, because its words are the longest. The others: the smallest phone. */
const LONGEST_LANGUAGE = "bg";

/** Says whether Firefox and WebKit see a screen in this language, look and window too. */
function isForEveryBrowser(language: string, look: Look, window: TestWindow): boolean {
  if (language !== LONGEST_LANGUAGE) return look === LOOKS[0] && window === SMALLEST_WINDOW;
  return look === LOOKS[0] || WINDOWS_FOR_EVERY_LOOK.has(window.name);
}

/** The windows that find nearly every fault of a drawing: the least room, and two pages with a hinge between them. */
const WINDOWS_FOR_EVERY_PUSH: ReadonlySet<string> = new Set(["smallest phone", "open Fold"]);

/** Says whether a push waits for a screen in this language and window. The whole matrix takes 14 minutes on GitHub. */
function isForEveryPush(language: string, window: TestWindow): boolean {
  return language === LONGEST_LANGUAGE && WINDOWS_FOR_EVERY_PUSH.has(window.name);
}

/**
 * The tour is `companion.room` with every place filled, and is offered to nobody. In the smallest windows the things of a full shelf stand
 * closer than 24 px; a tap on the wall brings it near, where they are large. What a reader arranges, feature.companion.gifts.spec.ts tries.
 */
const SEEN_AS_ANOTHER: ReadonlySet<string> = new Set(["full.tour"]);

for (const language of APP_LANGUAGES) {
  test.describe(language, () => {
    test.use({ locale: language });
    for (const name of listScreens(MODULES)) {
      if (SEEN_AS_ANOTHER.has(name)) continue;
      for (const look of LOOKS) {
        for (const window of TEST_WINDOWS) {
          const tag = [
            ...(isForEveryBrowser(language, look, window) ? [] : [CHROMIUM_ALONE]),
            ...(isForEveryPush(language, window) ? [] : [AT_NIGHT]),
          ];
          test(`${name}, ${look}, ${window.name}`, { tag }, async ({ page }) => {
            // All that is new in every version stands there, and each check looks at every line of it.
            if (name === "main.about") test.slow();
            const screen = await openScreen(page, { name, window });
            await expect(page.locator("html")).toHaveAttribute("lang", language);
            await page.evaluate((one) => (document.documentElement.dataset["look"] = one), look);
            await loadBrowserChecks(page);
            for (const size of textSizesIn(window)) {
              await setTextSize(page, size);
              await runChecks(DRAWING_CHECKS, screen, `text at ${String(size)} %`);
            }
            await setTextSize(page, 100);
            await runChecks(BEHAVIOUR_CHECKS, screen, "in use");
          });
        }
      }
    }
  });
}
