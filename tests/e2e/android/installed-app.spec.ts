// The app as it is installed on a phone: that it opens without any permission, keeps a book after it was ended, and that the
// Back of the phone goes the way of the pages. What the screens do is tried in the browsers, with the same code.
import { _android as android, type AndroidDevice, expect, type Page, test } from "@playwright/test";
import { pick, sample } from "../support/given-files.ts";
import { PREPARED_BOOK } from "../support/go-to-screen.ts";
import {
  passFirstRunByHand,
  readerOf,
  readShownWords,
  shelfOf,
  turnPage,
  waitUntilTapsCount,
} from "../support/open-book.ts";

/** The build with which a computer may look into the pages: android/app/build.gradle.kts. */
const APP = "com.hoglit.app.debug";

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

test("a book is added, is still there at its page after the app was ended, and Back closes it", async () => {
  // Without its own helper on the device: it is only for touching other apps.
  const [device] = await android.devices({ omitDriverInstall: true });
  if (device === undefined) throw new Error("No Android device is connected: `adb devices`.");

  await run(device, `pm clear ${APP}`);
  const today = await startApp(device);
  await takePicture(device, "1-first-run");
  await passFirstRunByHand(today);
  await pick(today, [sample(PREPARED_BOOK)]);
  await expect(shelfOf(today).locator("[data-book]")).toHaveCount(1);
  await takePicture(device, "2-shelf");
  await openOnlyBook(today);
  const left = await turnPage(today);
  await takePicture(device, "3-reader");
  await run(device, `am force-stop ${APP}`);

  const tomorrow = await startApp(device);
  expect((await openOnlyBook(tomorrow)).slice(0, 200)).toBe(left.slice(0, 200));
  await run(device, "input keyevent KEYCODE_BACK");
  await expect(readerOf(tomorrow)).toHaveCount(0);

  // On the shelf there is nothing to go back to: the app leaves the front and is not ended.
  await run(device, "input keyevent KEYCODE_BACK");
  await expect
    .poll(() => run(device, "dumpsys activity activities | grep -m1 ResumedActivity"))
    .not.toContain(APP);
  expect(await run(device, `pidof ${APP}`)).not.toBe("");

  expect(await run(device, `dumpsys package ${APP}`)).not.toContain("android.permission.INTERNET");
  await device.close();
});
