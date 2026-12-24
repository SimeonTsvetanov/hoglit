// A part that loads late, does not load, cannot be drawn or loses its module. Playwright's own test and not ours: React
// writes every failure of a part to the console, which ours takes for a fault.
import { expect, type Page, test } from "@playwright/test";
import { OPEN_FOLD } from "../../support/windows.ts";
import {
  expectSeen,
  headingOf,
  holdBack,
  openPage,
  press,
  reachOf,
  screenOf,
  seenScreens,
  writeAddress,
} from "./layers.ts";

/** Loses these files on the way until the returned function is called. */
async function lose(page: Page, files: string): Promise<() => Promise<void>> {
  await page.route(files, (route) => route.abort());
  return () => page.unroute(files);
}

test("a screen that did not load says so, and Try again loads it", async ({ page }) => {
  const find = await lose(page, "**/late-screen-*.js");
  await openPage(page, { at: "#main.late" });
  const screen = screenOf(page, "main.late");
  await expect(screen.getByRole("alert")).toContainText("This part of the app did not open.");
  await expect(headingOf(page, "main.late")).toHaveText("Something is missing");
  await expect(headingOf(page, "main.late")).toBeFocused();
  await press(page, "Try again");
  await expect(screen.getByRole("alert")).toContainText("This part of the app did not open.");
  await expect(headingOf(page, "main.late")).toBeFocused();
  await find();
  await press(page, "Try again");
  await expect(screen).toContainText("here now");
  await expect(headingOf(page, "main.late")).toBeFocused();
});

test("a screen that did not load can be closed, and is loaded again when it opens again", async ({
  page,
}) => {
  const find = await lose(page, "**/late-screen-*.js");
  await openPage(page, { at: "#main.late" });
  await expect(page.getByRole("alert")).toBeVisible();
  await page.keyboard.press("Escape");
  await expectSeen(page, ["main.shelf"], "");
  await find();
  await writeAddress(page, "#main.late");
  await expect(screenOf(page, "main.late")).toContainText("here now");
});

test("a screen that cannot be drawn keeps its failure to itself", async ({ page }) => {
  await openPage(page, { at: "#main.a/main.faulty" });
  await expect(page.getByRole("alert")).toContainText("did not open");
  await press(page, "Close");
  await expectSeen(page, ["main.a"], "#main.a");
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("a section that did not load leaves the rest of its screen, and keeps the focus", async ({
  page,
}) => {
  const find = await lose(page, "**/late-section-*.js");
  await openPage(page, { at: "#main.sections" });
  const section = page.locator('[data-part="feature.made-up"] [data-part="feature.made-up"]');
  await expect(section.getByRole("alert")).toContainText("did not open");
  await expect(headingOf(page, "main.sections")).toHaveText("main.sections");
  await find();
  await press(page, "Try again");
  await expect(section).toContainText("the section");
  await expect(section).toBeFocused();
});

test("a slow screen can be closed and says that it opens, but not at once", async ({ page }) => {
  await page.route("**/late-screen-*.js", () => undefined); // never answered
  await openPage(page, { at: "#main.a" });
  await writeAddress(page, "#main.a/main.late");
  const heading = headingOf(page, "main.late");
  await expect(heading).toBeAttached();
  await expect(heading).toBeHidden();
  // Nothing in it can take the focus while it is hidden, so its place holds it.
  await expect(screenOf(page, "main.late").locator("[data-part]")).toBeFocused();
  await expect(heading).toBeVisible();
  await expect(heading).toHaveText("Opening…");
  // The next Tab leads to Close, and not to the top of the window.
  await page.keyboard.press("Tab");
  await expect(screenOf(page, "main.late").getByRole("button", { name: "Close" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expectSeen(page, ["main.a"], "#main.a");
});

test("a screen that is ready is drawn at once: React holds nothing back", async ({ page }) => {
  await page.clock.install();
  await openPage(page);
  // From here on no timer runs, so whatever waits for one never comes.
  await page.clock.pauseAt(Date.now() + 60_000);
  for (const name of ["main.a", "main.b"]) {
    await press(page, `open ${name}`);
    await expect(headingOf(page, name)).toHaveText(name);
  }
});

test("a screen that opens again is there at once, without its stand-in", async ({ page }) => {
  await openPage(page, { at: "#main.a" });
  await writeAddress(page, "#main.a/main.late");
  await expect(screenOf(page, "main.late")).toContainText("here now");
  await press(page, "Close");
  await expectSeen(page, ["main.a"], "#main.a");
  const standIns = await page.evaluate(async () => {
    let count = 0;
    const observer = new MutationObserver(() => {
      count += document.querySelectorAll(".loading-screen").length;
    });
    observer.observe(document.body, { childList: true, subtree: true });
    location.hash = "#main.a/main.late";
    while (document.querySelector('[data-screen="main.late"] p') === null) {
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    return count;
  });
  expect(standIns).toBe(0);
});

test("a failure whose words do not load either says that, and the next one is told in its own", async ({
  page,
}) => {
  await openPage(page, { at: "#main.sections" });
  await lose(page, "**/en-*.js");
  await press(page, "fail with RECORD_NEWER");
  await expect(page.getByRole("alert")).toContainText("Some texts did not load.");
  // Its words are those of the shell, which are there from the start.
  await press(page, "fail with PART_NOT_SHOWN");
  await expect(page.getByRole("alert")).toContainText("This part of the app did not open.");
});

test("a book that loads or did not open says so on one page, and nothing of it lies on the hinge", async ({
  page,
}) => {
  await page.route("**/late-screen-*.js", async (route) => {
    await expect(headingOf(page, "full.late")).toBeVisible();
    expect(await reachOf(headingOf(page, "full.late"))).toEqual([454, 757]); // beside the X
    await route.abort();
  });
  await openPage(page, { shape: OPEN_FOLD });
  await press(page, "open full.late");
  await expect(page.getByRole("alert")).toContainText("did not open");
  expect(await reachOf(screenOf(page, "full.late"))).toEqual([0, 841]);
  expect(await reachOf(headingOf(page, "full.late"))).toEqual([454, 757]);
  expect(await reachOf(page.getByRole("alert"))).toEqual([454, 817]);
});

test("a screen waits for the words of its module", async ({ page }) => {
  const letGo = await holdBack(page, "**/late-words-*.js");
  await openPage(page, { at: "#sheet.extra" });
  await expect(headingOf(page, "sheet.extra")).toHaveText("Opening…");
  letGo();
  await expect(headingOf(page, "sheet.extra")).toHaveText("sheet.extra");
});

test("a screen whose words did not load says so, and Try again loads them", async ({ page }) => {
  const find = await lose(page, "**/late-words-*.js");
  await openPage(page, { at: "#sheet.extra" });
  await expect(page.getByRole("alert")).toContainText("This part of the app did not open.");
  await find();
  await press(page, "Try again");
  await expect(headingOf(page, "sheet.extra")).toHaveText("sheet.extra");
});

test.describe("a module that is turned off", () => {
  test("takes its open screen along, and the focus goes back to its opener", async ({ page }) => {
    await openPage(page, { at: "#main.sections" });
    await press(page, "extra is on");
    await press(page, "turn me off");
    await expectSeen(page, ["main.sections"], "#main.sections");
    await expect(page.getByRole("button", { name: "extra is off" })).toBeFocused();
  });

  test("leaves its screen to the next module that has it, and takes it back", async ({ page }) => {
    await openPage(page, { at: "#main.twin" });
    for (const owner of ["extra", "made-up", "extra"]) {
      await expect(headingOf(page, "main.twin")).toHaveText(`twin of ${owner}`);
      await expect(headingOf(page, "main.twin")).toBeFocused();
      await press(page, "switch");
    }
  });

  test("cannot be opened until it is on again", async ({ page }) => {
    await openPage(page, { at: "#main.sections" });
    await press(page, "switch");
    await press(page, "extra is off");
    await expectSeen(page, ["main.sections"], "#main.sections");
    await press(page, "switch");
    await press(page, "extra is on");
    await expectSeen(page, ["sheet.extra"], "#main.sections/sheet.extra");
  });
});

test.describe("what could not be read at the start", () => {
  test("is told once for each kind of failure, and can be closed", async ({ page }) => {
    await openPage(page, { at: "?failures=STORAGE_BLOCKED,RECORD_NEWER,STORAGE_BLOCKED" });
    const notes = page.getByRole("alert");
    await expect(notes).toHaveCount(2);
    await notes.filter({ hasText: "cannot save" }).getByRole("button", { name: "Close" }).click();
    await expect(notes).toHaveCount(1);
    await expect(notes).toContainText("newer version");
    await notes.getByRole("button", { name: "Close" }).press("Enter");
    await expect(notes).toHaveCount(0);
    await expect(headingOf(page, "main.shelf")).toBeFocused();
  });

  test("leaves room for the screen on the smallest phone, however much it is", async ({ page }) => {
    await openPage(page, {
      at: "?failures=STORAGE_BLOCKED,RECORD_NEWER,RECORD_DAMAGED,STORAGE_FULL",
      shape: { width: 320, height: 568, hinge: undefined, posture: "flat" },
    });
    await expect(page.getByRole("alert").last()).toContainText("There is no space left");
    const box = await seenScreens(page).evaluate((screen) => {
      const { height, bottom } = screen.getBoundingClientRect();
      return { height, bottom };
    });
    expect(box.height).toBeGreaterThan(200);
    expect(box.bottom).toBe(568);
  });

  for (const [locale, sentence] of [
    ["en", "These did not arrive: “NAME”."],
    ["bg", "Тези не пристигнаха: „NAME“."],
  ] as const) {
    test.describe(`in the language ${locale}`, () => {
      test.use({ locale });

      test("names a book that did not arrive, and a long name breaks", async ({ page }) => {
        const name = `${"alice_in_wonderland_".repeat(5)}.epub`;
        await openPage(page, {
          at: `?left=${name}`,
          shape: { width: 320, height: 568, hinge: undefined, posture: "flat" },
        });
        const note = page.getByRole("alert");
        await expect(note).toContainText(sentence.replace("NAME", name));
        const overflow = await note.evaluate((box) => box.scrollWidth - box.clientWidth);
        expect(overflow).toBe(0);
      });
    });
  }
});
