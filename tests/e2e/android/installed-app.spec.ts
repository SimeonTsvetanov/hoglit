// The app as it is installed on a phone: what only the phone can do or take away. It keeps a book after it was ended, Back goes
// the way of the pages, the volume keys turn, a book comes from another app, a recording plays on with the screen off, and so
// does a voice of the phone. What the screens do is tried in the browsers, with the same code.
import {
  _android as android,
  type AndroidDevice,
  expect,
  type Locator,
  type Page,
  test,
} from "@playwright/test";
import { type FileToPick, recording, sample } from "../support/given-files.ts";
import { PREPARED_BOOK } from "../support/go-to-screen.ts";
import { openFromMenu } from "../support/open-from-menu.ts";
import {
  passFirstRunByHand,
  readerOf,
  readShownWords,
  shelfOf,
  tapAt,
  turnPage,
  waitUntilTapsCount,
} from "../support/open-book.ts";
import { takePicture as takePictureOfPage } from "../support/windows.ts";

/** The build with which a computer may look into the pages: android/app/build.gradle.kts. */
const APP = "com.hoglit.app.debug";

/** The right that Android asks the reader for, since Android 13. */
const MAY_REMIND = "android.permission.POST_NOTIFICATIONS";

const playerOf = (page: Page) => page.locator('[data-screen="full.player"]');

const run = async (device: AndroidDevice, command: string): Promise<string> =>
  (await device.shell(command)).toString();

/** Takes a picture of the whole phone, with its bars, which the page cannot see. try-on-emulator.sh fetches them. */
const takePicture = (device: AndroidDevice, name: string): Promise<string> =>
  run(device, `mkdir -p /sdcard/hoglit && screencap -p /sdcard/hoglit/${name}.png`);

/** Starts the app as a tap on its icon does, and returns its page. */
async function startApp(device: AndroidDevice): Promise<Page> {
  await run(device, `am start -W -n ${APP}/com.hoglit.app.MainActivity`);
  const page = await (await device.webView({ pkg: APP })).page();
  await expect(shelfOf(page).getByRole("heading", { level: 1 })).toBeVisible();
  return page;
}

/** Opens the only book of the shelf and returns the words of its open page. */
async function openOnlyBook(page: Page): Promise<string> {
  await shelfOf(page).locator("[data-book]").getByRole("button").first().click();
  await waitUntilTapsCount(page);
  await expect.poll(() => readShownWords(page)).not.toBe("");
  return readShownWords(page);
}

/** So many letters stand on a page that is no title and no list. */
const FULL_PAGE = 500;

/** Holds a word with a finger of the phone, and returns the bar that then stands on the page. */
async function holdWord(device: AndroidDevice, page: Page): Promise<Locator> {
  const { x, y } = await page.evaluate(() => {
    const box = document.querySelector("[data-book-pages]")?.getBoundingClientRect();
    if (box === undefined) throw new Error("No book is open.");
    const at = { x: box.x + box.width * 0.4, y: box.y + box.height * 0.4 };
    return { x: Math.round(at.x * devicePixelRatio), y: Math.round(at.y * devicePixelRatio) };
  });
  const bar = readerOf(page).getByRole("group", { name: "Selected words" });
  await expect(async () => {
    // The finger can come down between two words.
    const place = `${String(x + Math.round(Math.random() * 80))} ${String(y)}`;
    await run(device, `input swipe ${place} ${place} 900`);
    await expect(bar).toBeVisible({ timeout: 2000 });
  }).toPass();
  return bar;
}

/** Marks a held word: ours are the handles and the bar, and the phone shows none of its own. */
async function markHeldWord(device: AndroidDevice, page: Page): Promise<void> {
  const bar = await holdWord(device, page);
  await takePicture(device, "3a-held-word");
  expect(await run(device, "dumpsys window windows")).not.toMatch(/PopupWindow|Floating ?Toolbar/i);
  await bar.getByRole("button", { name: "Yellow" }).click();
  await expect(bar).toHaveCount(0);
  await waitUntilTapsCount(page);
}

/** Turns to a page full of text: a title page has only a word or two. Returns it, and the page before it. */
async function turnToFullPage(page: Page): Promise<{ before: string; now: string }> {
  let before = await readShownWords(page);
  let now = await turnPage(page);
  while (now.length < FULL_PAGE) {
    before = now;
    now = await turnPage(page);
  }
  return { before, now };
}

/** Writes into the log what the page and the phone say, for a test that failed: nobody can look at this phone afterwards. */
async function tellState(device: AndroidDevice, name: string): Promise<void> {
  await takePicture(device, name);
  console.warn("on the screen:", JSON.stringify(wordsOf(await lookAtPhone(device))));
  const page = await (await device.webView({ pkg: APP })).page();
  const seen = await page.evaluate(async () => {
    const start = performance.now();
    const frame = new Promise<number>((done) => {
      requestAnimationFrame(() => {
        done(performance.now() - start);
      });
      setTimeout(done, 5000, -1);
    });
    return {
      at: Math.round(start),
      frame: await frame,
      visibility: document.visibilityState,
      address: location.hash,
      books: document.querySelectorAll("[data-book]").length,
      words: document.body.innerText.slice(0, 1500),
    };
  });
  console.warn("state:", name, JSON.stringify(seen));
  console.warn(`picture ${name}.png`, (await takePictureOfPage(page)).toString("base64"));
  const log = await run(
    device,
    "logcat -d -s Capacitor Capacitor/Console Capacitor/Plugin AndroidRuntime",
  );
  const lines = log.split("\n").filter((line) => !/local request: .*\/(assets|icon)/.test(line));
  console.warn("phone:", lines.slice(-150).join("\n"));
}

/** Asks the phone what stands on its screen, also when that is not our app. Empty while something moves. */
function lookAtPhone(device: AndroidDevice): Promise<string> {
  const file = "/sdcard/window.xml";
  // Without the file of the look before: while something moves there is no new one, and the old one would lead beside it.
  return run(device, `rm -f ${file}; uiautomator dump ${file} 2>&1; cat ${file}`);
}

/** Every word in such an answer, or the answer itself when it has none: then it says why. */
function wordsOf(screen: string): readonly string[] {
  const words = [...screen.matchAll(/(?:text|content-desc)="([^"]+)"/g)].map(
    ([, word]) => word ?? "",
  );
  return words.length > 0 ? words : [screen.slice(0, 500)];
}

/** Taps what the phone itself shows, such as a window of the system, by its words. No page knows of it. */
async function tapOnPhone(device: AndroidDevice, words: string, timeout = 60_000): Promise<void> {
  const place = new RegExp(
    `(?:text|content-desc)="${words}"[^>]*bounds="\\[(\\d+),(\\d+)\\]\\[(\\d+),(\\d+)\\]"`,
    "i",
  );
  const look = async (): Promise<readonly number[]> =>
    (place.exec(await lookAtPhone(device)) ?? []).slice(1).map(Number);
  let box: readonly number[] = [];
  await expect
    .poll(async () => (box = await look()), {
      message: `"${words}" is on the screen of the phone`,
      timeout,
    })
    .toHaveLength(4);
  const [left = 0, top = 0, right = 0, bottom = 0] = box;
  await run(device, `input tap ${String((left + right) / 2)} ${String((top + bottom) / 2)}`);
}

/** Puts a file among the downloads of the phone, and tells the phone of it. */
async function download(device: AndroidDevice, { name, buffer }: FileToPick): Promise<void> {
  await device.push(buffer, `/sdcard/Download/${name}`);
  await run(
    device,
    "content call --uri content://media --method scan_volume --arg external_primary",
  );
}

/**
 * Adds a book as a reader does: it lies among the downloads, and a finger picks it in the file window of the phone. Playwright
 * cannot hand a file to the page here, because the app opens the window of the phone itself.
 */
async function pickOnPhone(device: AndroidDevice, page: Page, file: FileToPick): Promise<void> {
  await download(device, file);
  await shelfOf(page).getByRole("button", { name: "Add book" }).click();
  await expect
    .poll(() => run(device, "dumpsys activity activities | grep -m1 ResumedActivity"))
    .not.toContain(APP);
  // It opens with what is new on the phone, and Android lists no sound there. Again when a tap has met the list of places
  // while it still moved, and has closed it.
  await expect(async () => {
    await tapOnPhone(device, "Show roots", 10_000);
    await tapOnPhone(device, "Downloads", 10_000);
    await tapOnPhone(device, file.name.replace(/[.()[\]]/g, "\\$&"), 10_000);
  }).toPass({ timeout: 120_000 });
  await expect(shelfOf(page).locator("[data-book]")).toHaveCount(1);
}

/** Installs the app anew: nothing of an earlier test is left. */
async function findDevice(): Promise<AndroidDevice> {
  // Without its own helper on the device: it is only for touching other apps.
  const [device] = await android.devices({ omitDriverInstall: true });
  if (device === undefined) throw new Error("No Android device is connected: `adb devices`.");
  await run(device, "input keyevent KEYCODE_WAKEUP && wm dismiss-keyguard");
  await run(device, `pm clear ${APP} && logcat -c`);
  // Or the question whether the app may remind comes over the home screen in the middle of a test. One test below is about it.
  await run(device, `pm grant ${APP} ${MAY_REMIND} 2>&1`);
  // The first app without bars gets a note of Android over it, once in the life of a phone. It takes the keys until it is confirmed.
  await run(device, "settings put secure immersive_mode_confirmations confirmed");
  return device;
}

test.afterEach(async () => {
  const { status, expectedStatus, testId } = test.info();
  if (status === expectedStatus) return;
  const [device] = await android.devices({ omitDriverInstall: true });
  if (device !== undefined) await tellState(device, `failed-${testId}`);
});

test("a book is added, is still there at its page after the app was ended, and Back closes it", async () => {
  const device = await findDevice();
  const today = await startApp(device);
  await takePicture(device, "1-first-run");
  await passFirstRunByHand(today);
  await pickOnPhone(device, today, sample(PREPARED_BOOK));
  await takePicture(device, "2-shelf");
  await openOnlyBook(today);
  const { before: first, now: left } = await turnToFullPage(today);
  await takePicture(device, "3-reader");
  await markHeldWord(device, today);

  await run(device, "input keyevent KEYCODE_VOLUME_UP");
  await expect.poll(() => readShownWords(today)).toBe(first);
  await run(device, "input keyevent KEYCODE_VOLUME_DOWN");
  await expect.poll(() => readShownWords(today)).toBe(left);
  await waitUntilTapsCount(today);
  await run(device, `am force-stop ${APP}`);

  const tomorrow = await startApp(device);
  expect((await openOnlyBook(tomorrow)).slice(0, 200)).toBe(left.slice(0, 200));
  await run(device, "input keyevent KEYCODE_BACK");
  await expect(readerOf(tomorrow)).toHaveCount(0);

  // What Settings says of the space: whether the phone keeps the books, which only a phone can answer.
  await openFromMenu(tomorrow, "Settings");
  await tomorrow.getByRole("region", { name: "Space on this device" }).scrollIntoViewIfNeeded();
  await takePicture(device, "7-space");
  // The book is read where it lies among the downloads: the app holds no copy of it.
  await expect(tomorrow.getByRole("region", { name: "Space on this device" })).toContainText(
    "No book takes up space here yet.",
  );
  // For the log of the run: what the web view of this phone promises.
  console.warn(
    "storage:",
    await tomorrow.evaluate(async () => [
      await navigator.storage.persisted(),
      await navigator.storage.persist(),
      await navigator.storage.estimate(),
    ]),
  );
  await run(device, "input keyevent KEYCODE_BACK");
  await expect(tomorrow.locator('[data-screen="main.settings"]')).toHaveCount(0);

  // On the shelf there is nothing to go back to: the app leaves the front and is not ended.
  await run(device, "input keyevent KEYCODE_BACK");
  await expect
    .poll(() => run(device, "dumpsys activity activities | grep -m1 ResumedActivity"))
    .not.toContain(APP);
  expect(await run(device, `pidof ${APP}`)).not.toBe("");

  // The app asks for these and for nothing else: a library that wants more shows here.
  const [, asked = ""] =
    /requested permissions:\n([\s\S]*?)\n\s*install permissions:/.exec(
      await run(device, `dumpsys package ${APP}`),
    ) ?? [];
  expect(asked.match(/android\.permission\.\w+/g)?.toSorted()).toEqual([
    "android.permission.FOREGROUND_SERVICE",
    "android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK",
    "android.permission.INTERNET",
    "android.permission.POST_NOTIFICATIONS", // the reminder to read
    "android.permission.RECEIVE_BOOT_COMPLETED", // and after a new start of the phone as well
    "android.permission.WAKE_LOCK",
  ]);
  await device.close();
});

/** How many lines of the screen the bars of the phone take from the page. */
const linesOfBars = (page: Page): Promise<number> =>
  page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement("div"));
    probe.style.cssText =
      "position:fixed;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)";
    const { paddingTop, paddingBottom } = getComputedStyle(probe);
    probe.remove();
    return screen.height - innerHeight + parseFloat(paddingTop) + parseFloat(paddingBottom);
  });

test("the app always has the whole screen, and a swipe brings the bars of the phone for a moment", async () => {
  const device = await findDevice();
  await run(device, "cmd overlay enable-exclusive com.android.internal.systemui.navbar.gestural");
  const page = await startApp(device);
  await passFirstRunByHand(page);
  await expect.poll(() => linesOfBars(page)).toBeLessThan(2);
  await takePicture(device, "21-full-screen");

  await test.step("a swipe from the top brings the clock, and it goes by itself", async () => {
    await run(device, "input swipe 500 1 500 500 200");
    await expect.poll(() => linesOfBars(page)).toBeGreaterThan(10);
    await run(device, "cmd statusbar collapse"); // a slow emulator can take the same swipe for the messages of the phone, too
    await expect.poll(() => linesOfBars(page), { timeout: 15_000 }).toBeLessThan(2);
  });

  await openFromMenu(page, "Settings");
  const settings = page.locator('[data-screen="main.settings"]');
  await test.step("one gesture is enough to go back", async () => {
    // A reader has seen the screen before they leave it. In a slow emulator the gesture came while its parts were still being drawn.
    await expect(settings.getByRole("region", { name: "Privacy" })).toBeVisible();
    await page.waitForTimeout(2000);
    const [, wide = "", high = ""] = /(\d+)x(\d+)/.exec(await run(device, "wm size")) ?? [];
    const middle = String(Math.round(Number(high) / 2));
    await run(
      device,
      `input swipe 1 ${middle} ${String(Math.round(Number(wide) / 2))} ${middle} 150`,
    );
    await expect(settings).toHaveCount(0);
  });

  await pickOnPhone(device, page, sample(PREPARED_BOOK));
  for (const way of ["gestural", "threebutton"]) {
    await test.step(`Back from a book leaves no bars behind: ${way}`, async () => {
      // Another way of going back lets Android begin every app anew, and the page of before is gone with it.
      await run(device, `am force-stop ${APP}`);
      await run(device, `cmd overlay enable-exclusive com.android.internal.systemui.navbar.${way}`);
      await run(device, "sleep 3");
      const page = await startApp(device);
      await openOnlyBook(page);
      await expect.poll(() => linesOfBars(page), { timeout: 15_000 }).toBeLessThan(2);
      const [, wide = "", high = ""] = /(\d+)x(\d+)/.exec(await run(device, "wm size")) ?? [];
      const [right, below] = [Number(wide), Number(high)];
      if (way === "gestural") {
        const across = `${String(below / 2)} ${String(right / 2)} ${String(below / 2)}`;
        await run(device, `input swipe 1 ${across} 150`);
      } else {
        // The buttons are hidden, too. The swipe from above brings them with the clock. This emulator does
        // nothing at a swipe from below.
        await run(device, "input swipe 500 1 500 500 200");
        await expect.poll(() => linesOfBars(page)).toBeGreaterThan(10);
        await run(device, "cmd statusbar collapse");
        await run(device, "input keyevent KEYCODE_BACK");
      }
      const lines: number[] = [];
      for (let look = 0; look < 20; look += 1) {
        lines.push(Math.round(await linesOfBars(page)));
        await page.waitForTimeout(150);
      }
      console.warn(`bars after Back, ${way}:`, lines.join(" "));
      await takePicture(device, `24-back-${way}`);
      await expect(readerOf(page)).toHaveCount(0);
      expect(lines.slice(8).every((one) => one < 2)).toBe(true);
    });
  }
  await device.close();
});

test("a book that another app opens with ours comes onto the shelf", async () => {
  const device = await findDevice();
  await passFirstRunByHand(await startApp(device));
  const book = sample(PREPARED_BOOK);
  await download(device, book);
  const found = await run(
    device,
    `content query --uri content://media/external/file --projection _id --where "_display_name='${book.name}'"`,
  );
  const id = /_id=(\d+)/.exec(found)?.[1];
  expect(id, found).toBeDefined();
  await run(
    device,
    `am start -W -a android.intent.action.VIEW -t application/epub+zip --grant-read-uri-permission ` +
      `-d content://media/external/file/${id ?? ""} ${APP}`,
  );
  const page = await (await device.webView({ pkg: APP })).page();
  await expect(shelfOf(page).locator("[data-book]")).toHaveCount(1);
  await device.close();
});

test("a picked book is not copied: when its file is gone, the book says so", async () => {
  const device = await findDevice();
  const page = await startApp(device);
  await passFirstRunByHand(page);
  const book = sample(PREPARED_BOOK);
  await pickOnPhone(device, page, book);
  // Swiped away as soon as it is on the shelf: where it lies has to be on the disk by then.
  await run(device, `am force-stop ${APP}`);
  const again = await startApp(device);
  await openOnlyBook(again);
  await run(device, "input keyevent KEYCODE_BACK");
  await expect(readerOf(again)).toHaveCount(0);
  await takePicture(device, "11-picked");
  await run(device, `rm "/sdcard/Download/${book.name}"`);
  await shelfOf(again)
    .getByRole("button", { name: /^Alice/ })
    .first()
    .click();
  await expect(again.getByText("This file can no longer be read.")).toBeVisible();
  await device.close();
});

test("nothing is lost when the page ends under a book, or when Android empties the web view", async () => {
  const device = await findDevice();
  const page = await startApp(device);
  await passFirstRunByHand(page);
  // A book with a cover of its own, or nobody could see that the cover has come back.
  await pickOnPhone(device, page, sample("childs-garden"));
  await expect(shelfOf(page).locator("[data-book] img").first()).toBeVisible();
  await openOnlyBook(page);
  await turnPage(page);
  const left = await turnPage(page);
  // The place is written, and the second copy is taken: it waits until the start has been quiet for some seconds.
  await page.waitForTimeout(8000);

  const app = page.context();
  const process = await run(device, `pidof ${APP}`);
  const next = app.waitForEvent("page");
  const devtools = await app.newCDPSession(page);
  // Never answered: whoever would do so has ended.
  void devtools.send("Page.crash").catch(() => undefined);
  const again = await next;
  await expect.poll(() => readShownWords(again)).toBe(left);
  await takePicture(device, "12-after-crash");
  expect(await run(device, `pidof ${APP}`), "the app itself has not ended").toBe(process);
  await waitUntilTapsCount(again);
  await run(device, "input keyevent KEYCODE_BACK");
  await expect(readerOf(again)).toHaveCount(0);
  await expect(shelfOf(again).locator("[data-book]")).toHaveCount(1);

  // What Android does when the phone runs out of space. The books beside the records go too.
  await run(device, `am force-stop ${APP}`);
  const web = "app_webview/Default";
  const before = await run(device, `run-as ${APP} ls ${web}`);
  expect(before).toContain("IndexedDB");
  await run(device, `run-as ${APP} sh -c "rm -rf '${web}/IndexedDB' '${web}/File System'"`);
  expect(await run(device, `run-as ${APP} ls ${web}`)).not.toContain("IndexedDB");
  const tomorrow = await startApp(device);
  await expect(shelfOf(tomorrow).locator("[data-book]")).toHaveCount(1);
  await expect(shelfOf(tomorrow).locator("[data-book] img").first()).toBeVisible();
  await takePicture(device, "13-brought-back");
  expect(await openOnlyBook(tomorrow)).toBe(left);
  await device.close();
});

test("the widget on the home screen shows the hedgehog, and goes on with the book", async () => {
  const device = await findDevice();
  const page = await startApp(device);
  await passFirstRunByHand(page);
  await pickOnPhone(device, page, sample(PREPARED_BOOK));
  await openOnlyBook(page);
  const { now: left } = await turnToFullPage(page);
  const look = `am start -W -n ${APP}/com.hoglit.app.widget.WidgetLook`;
  const seen = async (): Promise<string> => wordsOf(await lookAtPhone(device)).join("; ");
  // The page tells it some seconds after the start.
  await expect
    .poll(() => run(device, `run-as ${APP} ls files/widget 2>&1`), { timeout: 60_000 })
    .toContain("view.json");
  await run(device, look);
  // The wide one has all its words, though nobody tells it how large it is while it is drawn.
  await expect.poll(seen).toMatch(/Level 1[^]*0 of 30 min today[^]*Continue/);
  await takePicture(device, "14-widget-sizes");
  await run(device, "input keyevent KEYCODE_BACK");
  await run(device, "cmd uimode night yes");
  await run(device, look);
  await expect.poll(seen).toContain("0 of 30 min today");
  await takePicture(device, "15-widget-sizes-evening");
  await run(device, "cmd uimode night no");

  await run(device, `${look} --ez pin true`);
  await tapOnPhone(device, "Add to home screen");
  await run(device, "input keyevent KEYCODE_HOME");
  await expect.poll(seen).toContain("Level 1, 0 of 30 min today");
  await takePicture(device, "16-widget");

  // The app has ended in the background, as Android does with what nobody has looked at for a while.
  await run(device, `am kill ${APP}`);
  await expect.poll(() => run(device, `pidof ${APP}`)).toBe("");
  await tapOnPhone(device, "Continue");
  const again = await (await device.webView({ pkg: APP })).page();
  await expect.poll(() => readShownWords(again)).toBe(left);
  await waitUntilTapsCount(again);
  await run(device, "input keyevent KEYCODE_BACK");
  await expect(readerOf(again)).toHaveCount(0);
  // Once more while it runs.
  await run(device, "input keyevent KEYCODE_HOME");
  await tapOnPhone(device, "Continue");
  await expect.poll(() => readShownWords(again)).toBe(left);
  await device.close();
});

test("the phone asks whether the app may remind, and then reminds while the app is closed", async () => {
  const device = await findDevice();
  await run(device, `pm revoke ${APP} ${MAY_REMIND}; pm clear ${APP}`);
  const page = await startApp(device);
  await passFirstRunByHand(page);
  await tapOnPhone(device, "Allow");
  const plan = (): Promise<string> => run(device, `run-as ${APP} cat files/reminders.json 2>&1`);
  await expect.poll(plan).toContain("T20:00");
  await run(device, "input keyevent KEYCODE_HOME");
  await expect.poll(() => run(device, `dumpsys alarm | grep -c ${APP}`)).not.toBe("0");
  // The evening has come: the first reminder is moved to the beginning of this day, and the phone wakes the app.
  const today = (await run(device, "date +%F")).trim();
  const due = [{ at: `${today}T00:00`, title: "Quill", text: "One little page?" }];
  const file = Buffer.from(JSON.stringify(due)).toString("base64");
  await run(
    device,
    `run-as ${APP} sh -c 'echo ${file} | base64 -d > files/reminders.json'; am kill ${APP}`,
  );
  await run(
    device,
    `am broadcast -n ${APP}/com.hoglit.app.reminder.ReminderReceiver -a com.hoglit.app.REMINDER_DUE`,
  );
  await run(device, "cmd statusbar expand-notifications");
  await expect.poll(() => lookAtPhone(device)).toContain("One little page?");
  await takePicture(device, "17-reminder");
  await tapOnPhone(device, "One little page\\?");
  await expect
    .poll(() => run(device, "dumpsys activity activities | grep -m1 ResumedActivity"))
    .toContain(APP);
  await device.close();
});

test("the picture of the hedgehog goes to the window in which the phone offers its apps", async () => {
  const device = await findDevice();
  const page = await startApp(device);
  await passFirstRunByHand(page);
  await page.evaluate(() => {
    location.hash = "companion.home";
  });
  await page.getByRole("button", { name: "A picture to share" }).click();
  await expect(page.locator(".card-picture")).toBeVisible();
  await takePicture(device, "20-card");
  await page.getByRole("button", { name: "Share", exact: true }).click();
  await expect
    .poll(() => run(device, "dumpsys activity activities | grep -m1 ResumedActivity"))
    .toMatch(/Chooser|Resolver/);
  await expect.poll(() => lookAtPhone(device), { timeout: 20_000 }).toMatch(/image/i);
  await takePicture(device, "21-card-shared");
  await run(device, "input keyevent KEYCODE_BACK");
  await expect(page.locator(".card-picture")).toBeVisible();
  await device.close();
});

test("a free book and a free recording come from their libraries at one touch @real-library", async () => {
  test.setTimeout(480_000); // because the libraries of the real world are slow at times
  const device = await findDevice();
  const page = await startApp(device);
  await passFirstRunByHand(page);
  const list = page.locator('[data-screen="main.free-books"]');
  const sheet = page.locator('[data-screen="sheet.free-book"]');
  const take = async (title: string): Promise<void> => {
    // For an English reader the Bulgarian books come last, so they are looked for.
    await list.getByRole("textbox", { name: "Search" }).fill(title);
    await list
      .getByRole("button", { name: new RegExp(`^${title}`) })
      .first()
      .click();
    await sheet.getByRole("button", { name: "Put it on my shelf" }).click();
    await expect(sheet.getByRole("heading", { name: "It is on your shelf!" })).toBeVisible({
      timeout: 180_000, // with every try that the app makes when a library is busy
    });
  };
  await openFromMenu(page, "Free books");
  await take("Епопея на забравените");
  await takePicture(device, "17-free-book");
  await sheet.getByRole("button", { name: "Read" }).click();
  await waitUntilTapsCount(page);
  await turnToFullPage(page); // past the cover, which has no words
  await run(device, "input keyevent KEYCODE_BACK");
  await expect(readerOf(page)).toHaveCount(0);

  await openFromMenu(page, "Free books");
  await list.getByRole("button", { name: "To listen to" }).click();
  await take("Стихотворения");
  await sheet.getByRole("button", { name: "Listen" }).click();
  await expect(playerOf(page)).toBeVisible();
  await takePicture(device, "18-free-recording");
  await run(device, "input keyevent KEYCODE_BACK");
  await expect(shelfOf(page).locator("[data-book]")).toHaveCount(2);
  await device.close();
});

test("the books in a folder of the phone come onto the shelf, and are read from there", async () => {
  const device = await findDevice();
  const page = await startApp(device);
  await passFirstRunByHand(page);
  const { name, buffer } = sample(PREPARED_BOOK);
  // The phone lists its folders by name and shows ten or so: one further down in the alphabet may lie below the edge.
  await run(device, "rm -rf /sdcard/Books && mkdir -p /sdcard/Books/Novels");
  await device.push(buffer, `/sdcard/Books/Novels/${name}`);

  await openFromMenu(page, "Settings");
  const section = page.getByRole("region", { name: "Folder for your books" });
  await section.getByRole("button", { name: "Choose a folder" }).click();
  await tapOnPhone(device, "Books");
  await takePicture(device, "8-choose-folder");
  await tapOnPhone(device, "Use this folder");
  await tapOnPhone(device, "Allow");
  await expect(shelfOf(page).locator("[data-book]")).toHaveCount(1);
  await takePicture(device, "9-from-folder");
  // For the log of the run: how the web view of this phone answers for a part of a file.
  console.warn(
    "ten bytes:",
    await page.evaluate(async (address) => {
      const answer = await fetch(address, { headers: { range: "bytes=10-19" } });
      const { byteLength } = await answer.arrayBuffer();
      return [answer.status, answer.headers.get("content-range"), byteLength];
    }, `/_capacitor_content_/com.android.externalstorage.documents/tree/primary%3ABooks/document/primary%3ABooks%2FNovels%2F${name}`),
  );
  expect(await openOnlyBook(page)).not.toBe("");

  // The phone remembers the folder, and what is new in it comes by itself.
  await run(device, `am force-stop ${APP}`);
  const { buffer: sound } = recording("The Sea.mp3", { seconds: 60, title: "The Sea" });
  await device.push(sound, "/sdcard/Books/The Sea.mp3");
  const tomorrow = await startApp(device);
  await expect(shelfOf(tomorrow).locator("[data-book]")).toHaveCount(2);
  await shelfOf(tomorrow).getByRole("button", { name: "The Sea", exact: true }).click();
  await playerOf(tomorrow).getByRole("button", { name: "Play" }).click();
  await expect
    .poll(async () => Number(await playerOf(tomorrow).getByRole("slider").inputValue()))
    .toBeGreaterThan(1);
  await takePicture(device, "10-sound-from-folder");
  await playerOf(tomorrow).getByRole("button", { name: "Pause" }).click();
  await run(device, "input keyevent KEYCODE_BACK");
  await expect(playerOf(tomorrow)).toHaveCount(0);

  // When the file is gone, the book says so.
  await openFromMenu(tomorrow, "Settings");
  await expect(tomorrow.getByRole("region", { name: "Folder for your books" })).toContainText(
    "Your books come from “Books”",
  );
  await run(device, "input keyevent KEYCODE_BACK");
  await run(device, "rm -rf /sdcard/Books/Novels");
  await shelfOf(tomorrow)
    .getByRole("button", { name: /^Alice/ })
    .first()
    .click();
  await expect(tomorrow.getByText("This file can no longer be read.")).toBeVisible();
  await device.close();
});

test("a recording plays on with the screen off, and the buttons outside of the app work", async () => {
  const device = await findDevice();
  const page = await startApp(device);
  await passFirstRunByHand(page);
  await pickOnPhone(device, page, recording("The Sea.mp3", { seconds: 300, title: "The Sea" }));
  await shelfOf(page).getByRole("button", { name: "The Sea", exact: true }).click();
  await playerOf(page).getByRole("button", { name: "Play" }).click();
  const place = async (): Promise<number> =>
    Number(await playerOf(page).getByRole("slider").inputValue());
  await expect.poll(place).toBeGreaterThan(1);
  await takePicture(device, "4-player");
  // The picture of the phone showed old parts of the page among the new ones (2026-12-25). Is it the page, or how this phone
  // without a graphics card draws it? This one comes from the page itself.
  console.warn("picture 4-player-page.png", (await takePictureOfPage(page)).toString("base64"));

  await run(device, "input keyevent KEYCODE_SLEEP");
  const before = await place();
  await expect.poll(place, { timeout: 60_000 }).toBeGreaterThan(before + 25);
  await run(device, "input keyevent KEYCODE_WAKEUP");
  await expect.poll(() => run(device, "dumpsys media_session")).toContain("The Sea");
  await takePicture(device, "5-lock-screen");

  await run(device, "input keyevent KEYCODE_MEDIA_PAUSE");
  await expect(playerOf(page).getByRole("button", { name: "Play" })).toBeAttached();
  await run(device, "input keyevent KEYCODE_MEDIA_PLAY");
  await expect(playerOf(page).getByRole("button", { name: "Pause" })).toBeAttached();

  // A louder voice goes through a sound graph, which no browser promises to keep alive.
  await playerOf(page).getByRole("button", { name: "Sound" }).click();
  const sound = page.locator('[data-screen="sheet.sound"]');
  await sound.getByRole("button", { name: "Louder", exact: true }).click();
  await takePicture(device, "19-sound");
  await sound.getByRole("button", { name: "Close" }).click();
  await run(device, "input keyevent KEYCODE_SLEEP");
  const louderFrom = await place();
  await expect.poll(place, { timeout: 60_000 }).toBeGreaterThan(louderFrom + 25);
  await run(device, "input keyevent KEYCODE_WAKEUP");
  await device.close();
});

// No test before it on the same phone may play a sound: Android gives the keys of a headset to the app that was heard last, and so
// the recording above once hid that a voice alone never got them (2026-12-27). The parts of android.yml keep the two apart.
/** Returns the sentence that is marked in the open book, because a voice says it. */
const readSaid = (page: Page): Promise<string> =>
  page
    .frames()
    .find((one) => one.url() === "about:srcdoc")
    ?.evaluate(readMarkedWords) ?? Promise.resolve("");

test("a voice of the phone reads on with the screen off", async () => {
  const device = await findDevice();
  const page = await startApp(device);
  await passFirstRunByHand(page);
  await pickOnPhone(device, page, sample(PREPARED_BOOK));
  await openOnlyBook(page);
  await turnToFullPage(page);
  const said = (): Promise<string> => readSaid(page);
  await tapAt(page, 0.5);
  await readerOf(page).getByRole("button", { name: "More", exact: true }).click();
  await page.getByRole("button", { name: /^Read aloud/ }).click();
  const bar = readerOf(page).getByRole("group", { name: "Reading aloud" });
  await expect.poll(said).not.toBe("");
  await takePicture(device, "8-read-aloud");
  const first = await said();

  await run(device, "input keyevent KEYCODE_SLEEP");
  await expect
    .poll(() => run(device, "dumpsys media_session"))
    .toMatch(/Alice[\s\S]*state=PLAYING|state=PLAYING[\s\S]*Alice/);
  await page.waitForTimeout(45_000); // so long that a voice which stops with the screen has nothing more to say
  await run(device, "input keyevent KEYCODE_WAKEUP");
  await run(device, "wm dismiss-keyguard");
  await expect(bar.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect.poll(said).not.toBe(first);

  await run(device, "input keyevent KEYCODE_MEDIA_PAUSE");
  await expect(bar.getByRole("button", { name: "Go on reading aloud" })).toBeVisible();
  const last = await said();
  await run(device, "input keyevent KEYCODE_MEDIA_PLAY");
  await expect.poll(said, "It goes on").not.toBe(last);
  await device.close();
});

test("the way to the voices of the phone opens them, and Back returns to the book", async () => {
  const device = await findDevice();
  const page = await startApp(device);
  await passFirstRunByHand(page);
  await pickOnPhone(device, page, sample("chestnut-yard"));
  await openOnlyBook(page);
  await tapAt(page, 0.5);
  await readerOf(page).getByRole("button", { name: "More", exact: true }).click();
  await page.getByRole("button", { name: /^Read aloud/ }).click();
  await readerOf(page).getByRole("button", { name: "Voice, speed and sleep timer" }).click();
  await takePicture(device, "22-voices-of-app");
  const add = page
    .locator('[data-screen="sheet.voice"]')
    .getByRole("button", { name: "Add a voice: Bulgarian" });
  await add.click();

  const inFront = (): Promise<string> =>
    run(device, "dumpsys activity activities | grep -m1 ResumedActivity");
  await expect.poll(inFront).not.toContain(APP);
  console.warn("voices:", await inFront());
  await page.waitForTimeout(3000); // the other app draws itself, and no page can tell when
  await takePicture(device, "23-voices");
  await run(device, "input keyevent KEYCODE_BACK");
  await expect.poll(inFront).toContain(APP);
  // Nothing was added, so the way is still there.
  await expect(add).toBeVisible();
  await device.close();
});

test("our own voices are in the app: they read without a connection, and with the screen off", async () => {
  const device = await findDevice();
  const page = await startApp(device);
  await passFirstRunByHand(page);
  await pickOnPhone(device, page, sample("chestnut-yard"));
  await openOnlyBook(page);
  await turnToFullPage(page);
  await run(device, "svc wifi disable");
  await run(device, "svc data disable");
  await tapAt(page, 0.5);
  await readerOf(page).getByRole("button", { name: "More", exact: true }).click();
  await page.getByRole("button", { name: /^Read aloud/ }).click();
  // The phone has no Bulgarian voice, so the first of ours begins by itself.
  await expect.poll(() => readSaid(page), { timeout: 120_000 }).not.toBe("");
  await takePicture(device, "24-own-voice-reads");
  const bar = readerOf(page).getByRole("group", { name: "Reading aloud" });
  await bar.getByRole("button", { name: "Voice, speed and sleep timer" }).click();
  const sheet = page.locator('[data-screen="sheet.voice"]');
  await sheet.getByRole("button", { name: "Man 2", exact: true }).click();
  await expect(sheet.getByRole("button", { name: "Man 2", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await takePicture(device, "25-own-voices");
  await run(device, "input keyevent KEYCODE_BACK");
  const first = await readSaid(page);
  await run(device, "input keyevent KEYCODE_SLEEP");
  await page.waitForTimeout(45_000); // so long that a voice which stops with the screen has nothing more to say
  await expect.poll(() => run(device, "dumpsys media_session")).toContain("state=PLAYING");
  await run(device, "input keyevent KEYCODE_WAKEUP");
  await run(device, "wm dismiss-keyguard");
  await expect(bar.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect.poll(() => readSaid(page)).not.toBe(first);
  await run(device, "svc wifi enable");
  await run(device, "svc data enable");
  await device.close();
});

test("the English dictionary is on the phone, and explains a word without a connection", async () => {
  const device = await findDevice();
  const page = await startApp(device);
  await passFirstRunByHand(page);
  await pickOnPhone(device, page, sample(PREPARED_BOOK));
  await openOnlyBook(page);
  await turnToFullPage(page);
  await run(device, "svc wifi disable");
  await run(device, "svc data disable");
  const bar = await holdWord(device, page);
  await bar.getByRole("button", { name: "Dictionary" }).click();
  const sheet = page.locator('[data-screen="sheet.word"]');
  await sheet.getByRole("button", { name: /English dictionary/ }).click();
  // The finger may have come down on a name. Then no dictionary has it, but ours was read to say so.
  await expect(sheet).toContainText(/Saved in My words|None of your dictionaries/);
  await takePicture(device, "9-dictionary");
  await run(device, "svc wifi enable");
  await run(device, "svc data enable");
  await device.close();
});

/** Runs in the frame of the book. Returns the words that lie on a colour. */
function readMarkedWords(): string {
  return [...CSS.highlights.values()].flatMap((highlight) => [...highlight].map(String)).join(" ");
}

// Last, because it plays a sound: see the voice above.
test("a car finds the recordings, and plays the one that is chosen there", async () => {
  const device = await findDevice();
  const page = await startApp(device);
  await passFirstRunByHand(page);
  await pickOnPhone(device, page, recording("The Sea.mp3", { seconds: 300, title: "The Sea" }));
  await expect(shelfOf(page).getByRole("button", { name: "The Sea", exact: true })).toBeVisible();
  // The emulator has no car: a screen of the debug build asks as one does.
  await run(device, `am start -W -n ${APP}/com.hoglit.app.car.CarLook`);
  await expect
    .poll(async () => wordsOf(await lookAtPhone(device)).join("; "), { timeout: 60_000 })
    .toContain("All: The Sea");
  await takePicture(device, "20-car");
  await tapOnPhone(device, "All: The Sea");
  await expect(playerOf(page).getByRole("button", { name: "Pause" })).toBeAttached();
  await expect.poll(() => run(device, "dumpsys media_session")).toMatch(/state=PLAYING/);

  await run(device, "input keyevent KEYCODE_BACK");
  await playerOf(page).getByRole("button", { name: "Pause" }).click();
  await run(
    device,
    `am start -W -a android.media.action.MEDIA_PLAY_FROM_SEARCH -n ${APP}/com.hoglit.app.MainActivity --es query sea`,
  );
  await expect(playerOf(page).getByRole("button", { name: "Pause" })).toBeAttached();
  await device.close();
});
