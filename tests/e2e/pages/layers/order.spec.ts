// What lies over what, the address and Back, as a real browser does it. Every order of steps is tried in Node, in
// app/src/shell/layers/screen-history.property.test.ts; here are the ones where a browser could differ from the made-up
// one.
import type { Page } from "@playwright/test";
import { expect, test } from "../../support/test.ts";
import { OPEN_FOLD } from "../../support/windows.ts";
import { expectSeen, openPage, press, screenOf, settle, writeAddress } from "./layers.ts";

/** `open x` and `x instead` are buttons of every made-up screen; `close x` is the Close button of that screen. */
type Step =
  | `open ${string}`
  | `${string} instead`
  | `close ${string}`
  | `write ${string}`
  | "leave companion.room for main.a"
  | "Back"
  | "Forward"
  | "reload";

interface Row {
  readonly what: string;
  readonly at?: string;
  readonly onFold?: true;
  readonly steps: readonly Step[];
  readonly seen: readonly string[];
  readonly address: string;
}

const ROWS: readonly Row[] = [
  {
    what: "closing one and opening another in one tap both count",
    steps: ["open sheet.menu", "main.a instead"],
    seen: ["main.a"],
    address: "#main.a",
  },
  {
    what: "after that tap, Back closes the other",
    steps: ["open sheet.menu", "main.a instead", "Back"],
    seen: ["main.shelf"],
    address: "",
  },
  {
    what: "after closing the lower and then the top one, Back opens neither again",
    onFold: true,
    steps: [
      "open companion.room",
      "open main.a",
      "leave companion.room for main.a",
      "close main.a",
      "open sheet.menu",
      "Back",
    ],
    seen: ["main.shelf"],
    address: "",
  },
  {
    what: "a sheet stays above what opens after it, and Back closes it first",
    steps: ["open sheet.menu", "open full.reader", "Back"],
    seen: ["full.reader"],
    address: "#full.reader",
  },
  {
    what: "an address in another order is put right",
    at: "#sheet.menu/main.a",
    steps: [],
    seen: ["sheet.menu"],
    address: "#main.a/sheet.menu",
  },
  {
    what: "a linked screen closes without leaving the app",
    at: "#main.a",
    steps: ["close main.a", "open main.b", "Back"],
    seen: ["main.shelf"],
    address: "",
  },
  {
    what: "an address written over open screens opens what it names",
    steps: ["open main.a", "open sheet.menu", "write #main.b"],
    seen: ["main.b"],
    address: "#main.b",
  },
  {
    what: "and Back opens again what was there before",
    steps: ["open main.a", "write #main.b/sheet.menu", "Back"],
    seen: ["main.a"],
    address: "#main.a",
  },
  {
    what: "a reload keeps the screens and one Back for each",
    steps: ["open main.a", "open main.b", "reload", "Back", "Back"],
    seen: ["main.shelf"],
    address: "",
  },
  {
    what: "Forward opens again",
    steps: ["open main.a", "Back", "Forward"],
    seen: ["main.a"],
    address: "#main.a",
  },
  {
    what: "the home screen opened over another one is drawn once, and lies on top",
    steps: ["open main.a", "open main.shelf"],
    seen: ["main.shelf"],
    address: "#main.a/main.shelf",
  },
  {
    what: "a book takes both pages",
    onFold: true,
    steps: ["open companion.room", "open full.reader"],
    seen: ["full.reader"],
    address: "#companion.room/full.reader",
  },
  {
    what: "and gives its right one to a sheet",
    onFold: true,
    steps: ["open full.reader", "open sheet.menu"],
    seen: ["full.reader", "sheet.menu"],
    address: "#full.reader/sheet.menu",
  },
];

async function take(page: Page, step: Step): Promise<void> {
  if (step === "Back") await page.goBack();
  else if (step === "Forward") await page.goForward();
  else if (step === "reload") await page.reload();
  else if (step.startsWith("write ")) await writeAddress(page, step.slice("write ".length));
  else if (step === "leave companion.room for main.a") {
    await press(page, "main.a instead", "companion.room");
  } // the X of a screen that is not on top rests
  else if (step.startsWith("close ")) await press(page, "Close", step.slice("close ".length));
  else await press(page, step);
  await settle(page);
}

for (const { what, at = "", onFold, steps, seen, address } of ROWS) {
  test(what, async ({ page }) => {
    await openPage(page, { at, ...(onFold && { shape: OPEN_FOLD }) });
    for (const step of steps) await take(page, step);
    await expectSeen(page, seen, address);
    const drawn = await page
      .locator("[data-screen]")
      .evaluateAll((all) => all.map((one) => one.getAttribute("data-screen")));
    expect(drawn).toEqual([...new Set(drawn)]); // no screen is there twice
  });
}

const NO_DEAD_PRESS: readonly (readonly [string, readonly Step[]])[] = [
  ["Close", ["open main.a", "close main.a"]],
  ["an address that names no screen", ["write #nonsense"]],
];
for (const [what, steps] of NO_DEAD_PRESS) {
  test(`Back after ${what} leaves the app: there is no dead press`, async ({ page }) => {
    await page.goto("/window/");
    await openPage(page);
    for (const step of steps) await take(page, step);
    await page.goBack();
    expect(new URL(page.url()).pathname).toBe("/window/");
  });
}

test("an address written in the same moment as Close is pressed stays", async ({ page }) => {
  await openPage(page);
  await take(page, "open main.a");
  const close = screenOf(page, "main.a").getByRole("button", { name: "Close" });
  await close.evaluate(async (button: HTMLElement) => {
    let moves = 0;
    const bothHaveCome = new Promise<void>((resolve) => {
      window.addEventListener("popstate", () => {
        moves += 1;
        if (moves === 2) resolve();
      });
    });
    // In one task, so that the app is on its way back when the address changes.
    button.click();
    location.hash = "#main.b";
    await bothHaveCome;
  });
  await expectSeen(page, ["main.b"], "#main.b");
});

test("a covered screen cannot be reached with the keyboard", async ({ page }) => {
  await openPage(page);
  await press(page, "open main.a");
  const reached = new Set<string | null>();
  for (let tab = 0; tab < 30; tab += 1) {
    await page.keyboard.press("Tab");
    reached.add(
      await page.evaluate(
        () => document.activeElement?.closest("[data-screen]")?.getAttribute("data-screen") ?? null,
      ),
    );
  }
  expect(reached).toContain("main.a");
  expect(reached).not.toContain("main.shelf");
});
