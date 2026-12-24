// What may be open, and what comes first. How the history follows is tested in screen-history.test.ts.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type AppModule,
  type Registry,
  type RegistryOptions,
  startRegistry,
} from "../registry/index.ts";
import { closeScreen, openFirstScreen, openScreen } from "./address.ts";
import type { ChooseOpening, ScreenName } from "./feature.ts";
import { featureWith } from "./test/feature-with.ts";
import { MadeUpBrowser } from "./test/made-up-browser.ts";

/** Makes a feature with these screens. Nothing here draws them. */
const withScreens = (
  id: `feature.${string}`,
  names: readonly ScreenName[],
  switchedOff?: AppModule["switchedOff"],
): AppModule =>
  featureWith(
    id,
    Object.fromEntries(names.map((name) => [name, () => Promise.resolve(() => null)])),
    switchedOff,
  );

/** Makes a feature that is asked which screen comes first. */
const asking = (
  id: `feature.${string}`,
  chooseOpening: ChooseOpening,
  switchedOff?: AppModule["switchedOff"],
): AppModule =>
  featureWith(id, { "app.opening": () => Promise.resolve(chooseOpening) }, switchedOff);

const library = withScreens("feature.library", ["main.shelf", "main.month", "sheet.menu"]);
const BY_READER = { by: ["personal"], readerNotices: "No notes" } as const;
const notes = withScreens("feature.notes", ["main.notes"], BY_READER);

let browser: MadeUpBrowser;
/** What was written to the console, with the cause where there is one. A test that expects something takes it out. */
const reports: unknown[][] = [];
beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation((...report: unknown[]) => reports.push(report));
});
afterEach(() => {
  expect(reports.splice(0)).toEqual([]);
});

/** Opens the page at this address in a new browser, over the given modules. */
async function openPage(
  hash = "",
  modules: readonly AppModule[] = [library, notes],
  personalOff: RegistryOptions["personalOff"] = new Set(),
): Promise<Registry> {
  browser = new MadeUpBrowser(hash);
  vi.stubGlobal("window", browser.window);
  return startApp(modules, personalOff);
}

/** Starts the app in the browser that is there; a second time it is a reload. */
async function startApp(
  modules: readonly AppModule[],
  personalOff: RegistryOptions["personalOff"] = new Set(),
): Promise<Registry> {
  const registry = startRegistry({
    modules,
    bodies: [],
    dormant: new Set(),
    hasPro: true,
    personalOff,
    savePersonal: () => Promise.resolve({ ok: true, value: undefined }),
  });
  await openFirstScreen(registry);
  return registry;
}

const unknown = (names: string): string =>
  `No module of this build has the screen ${names}, so it does not open. Correct the name where the app opens it, ` +
  "or in the slots of its module: after the layer it may have only letters, digits and hyphens. " +
  "An address written by hand can hold any name.";

describe("openFirstScreen", () => {
  it("opens nothing over the home screens when nobody asks for anything", async () => {
    await openPage();
    expect(browser.address).toBe("");
  });

  it("opens what the first module answers that has an answer", async () => {
    await openPage("", [
      asking("feature.one", () => Promise.resolve(undefined)),
      asking("feature.two", () => Promise.resolve("main.month")),
      asking("feature.three", () => Promise.resolve("main.notes")),
      library,
      notes,
    ]);
    expect(browser.address).toBe("#main.month");
  });

  it("asks nobody when the address names a screen, also the home screen", async () => {
    const chooseOpening = vi.fn<ChooseOpening>(() => Promise.resolve("main.month"));
    const modules = [asking("feature.one", chooseOpening), library, notes];
    await openPage("#main.notes", modules);
    expect(browser.address).toBe("#main.notes");
    await openPage("#main.shelf", modules);
    expect(browser.address).toBe("");
    expect(chooseOpening).not.toHaveBeenCalled();
  });

  it("asks when the address names only screens that are off or gone, as a new reader with an old link", async () => {
    const chooseOpening = () => Promise.resolve("main.month" as const);
    const modules = [asking("feature.one", chooseOpening), library, notes];
    await openPage("#main.notes", modules, new Set([notes.id]));
    expect(browser.address).toBe("#main.month");
    await openPage("#main.lost", modules);
    expect(browser.address).toBe("#main.month");
    expect(reports.splice(0)).toEqual([[unknown("main.lost")]]);
  });

  it("does not ask a module that is off", async () => {
    const chooseOpening = vi.fn<ChooseOpening>(() => Promise.resolve("main.month"));
    const off = asking("feature.one", chooseOpening, BY_READER);
    await openPage("", [off, library], new Set([off.id]));
    expect(chooseOpening).not.toHaveBeenCalled();
    expect(browser.address).toBe("");
  });

  it("gives each module its own context", async () => {
    const [first, second] = [vi.fn<ChooseOpening>(), vi.fn<ChooseOpening>()];
    const registry = await openPage("", [
      asking("feature.one", first),
      asking("feature.two", second),
      library,
    ]);
    expect(first.mock.calls[0]?.[0]).toBe(registry.contextOf("feature.one"));
    expect(second.mock.calls[0]?.[0]).toBe(registry.contextOf("feature.two"));
  });

  it("opens a screen once that the address names twice", async () => {
    await openPage("#main.month/main.month");
    expect(browser.address).toBe("#main.month");
  });

  it("asks the next module when one fails, and says so", async () => {
    const cause = new Error("no answer");
    await openPage("", [
      asking("feature.one", () => Promise.reject(cause)),
      asking("feature.two", () => Promise.resolve("main.month")),
      library,
    ]);
    expect(browser.address).toBe("#main.month");
    expect(reports.splice(0)).toEqual([
      [
        "feature.one failed to say which screen comes first, so the app opens without its answer. " +
          'The cause follows; repair the function in its slot "app.opening".',
        cause,
      ],
    ]);
  });
});

describe("a screen that cannot be drawn is not opened", () => {
  it("when no module has it, and the console says so", async () => {
    await openPage("#main.lost/main.month");
    expect(browser.address).toBe("#main.month");
    expect(reports.splice(0)).toEqual([[unknown("main.lost")]]);
    openScreen("sheet.lost");
    expect(browser.address).toBe("#main.month");
    expect(reports.splice(0)).toEqual([[unknown("sheet.lost")]]);
  });

  it("when its name would divide the address, although a module has it", async () => {
    await openPage("", [library, withScreens("feature.notes", ["main.notes/all"])]);
    openScreen("main.notes/all");
    expect(browser.address).toBe("");
    expect(reports.splice(0)).toEqual([[unknown("main.notes/all")]]);
  });

  it("when its module is off, and nobody is told", async () => {
    const registry = await openPage();
    await registry.setPersonal("feature.notes", false);
    openScreen("main.notes");
    expect(browser.address).toBe("");
  });
});

describe("a screen with a book", () => {
  const FINGERPRINT = "9f".repeat(32);
  const reader = featureWith("feature.reader", {
    "full.reader": () => Promise.resolve(() => null),
    "app.has-book": () =>
      Promise.resolve((bookId: string) => Promise.resolve(bookId === FINGERPRINT)),
  });

  it("is there again when the app starts anew, and the address does not say which book", async () => {
    await openPage("", [library, reader]);
    openScreen("full.reader", { bookId: FINGERPRINT });
    expect(browser.address).toBe("#full.reader");
    await startApp([library, reader]);
    browser.settle(); // a book that is missing would be closed by a way back, which acts later
    expect(browser.address).toBe("#full.reader");
    // The same address without the state of the entry, as whoever is sent the link has it.
    await openPage(browser.address, [library, reader]);
    expect(browser.address).toBe("");
  });

  it("cannot be opened with a title for the id, and the message does not repeat that", async () => {
    await openPage("", [library, reader]);
    expect(() => {
      openScreen("full.reader", { bookId: "Под игото" });
    }).toThrow(
      /^full\.reader was opened with a bookId that cannot be the id of a book: an id has 1 to 128 characters, and each is a letter from a to z, small or capital, a digit or a hyphen\. Give the id of the book's record, never its title\.$/,
    );
    expect(browser.address).toBe("");
  });
});

describe("a module that is turned off while its screen is open", () => {
  it("closes it, and leaves no dead Back behind", async () => {
    const registry = await openPage();
    openScreen("main.notes");
    openScreen("sheet.menu");
    await registry.setPersonal("feature.notes", false);
    browser.settle();
    expect(browser.address).toBe("#sheet.menu");
    browser.travel(-1);
    expect(browser.address).toBe("");
    browser.travel(-1);
    expect(browser.hasLeft).toBe(true);
  });

  it("does not open it again by itself, and Forward does not either while it is off", async () => {
    const registry = await openPage();
    openScreen("main.notes");
    browser.travel(-1);
    await registry.setPersonal("feature.notes", false);
    browser.travel(1);
    expect(browser.address).toBe("");
    await registry.setPersonal("feature.notes", true);
    expect(browser.address).toBe("");
    openScreen("main.notes");
    expect(browser.address).toBe("#main.notes");
  });
});

describe("the home screen", () => {
  it("is not counted as open where it already lies, so no Back is dead", async () => {
    await openPage();
    openScreen("main.shelf");
    browser.travel(-1);
    expect(browser.hasLeft).toBe(true);
  });

  it("can come over another screen, and Back shows that one again", async () => {
    await openPage();
    openScreen("main.month");
    openScreen("main.shelf");
    expect(browser.address).toBe("#main.month/main.shelf");
    browser.travel(-1);
    expect(browser.address).toBe("#main.month");
  });

  it("stays when it is closed", async () => {
    await openPage();
    closeScreen("main.shelf");
    browser.settle();
    expect(browser.hasLeft).toBe(false);
  });
});

it("openScreen before the start says what to call first", async () => {
  vi.resetModules();
  const fresh = await import("./address.ts");
  const message = "No screen can open yet: call openFirstScreen, and wait for it, before this.";
  expect(() => {
    fresh.openScreen("main.month");
  }).toThrow(message);
});
