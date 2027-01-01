// The composition root of the Android app. It chooses the bodies and does nothing else. `vite build --mode android` starts it.
//
// What the reader keeps lies in the web view of the app itself, and a second copy of the records beside it, because Android may empty
// the web view. No browser has either, and both go with the app. Books can stay in a folder of the phone.
import {
  createAndroidFiles,
  type FilesBridge,
  type FolderBridge,
  type SaveBridge,
  openPlace,
} from "@app/platform/files/android";
import { createWebFiles } from "@app/platform/files/web";
import type { IdentityBridge } from "@app/platform/identity/android";
import { createLateIdentity } from "@app/platform/identity/late";
import { createAndroidKeys, type KeysBridge } from "@app/platform/keys/android";
import { createWebKeys } from "@app/platform/keys/web";
import { createAndroidMedia, type MediaBridge } from "@app/platform/media/android";
import { createWebMedia } from "@app/platform/media/web";
import type { BringBridge } from "@app/platform/net/android";
import { createLateNet } from "@app/platform/net/late";
import { createAndroidReminder, type ReminderBridge } from "@app/platform/reminder/android";
import { createNoReminder } from "@app/platform/reminder/web";
import { type CopyBridge, createAndroidStorage } from "@app/platform/storage/android";
import { createIndexedDbStorage } from "@app/platform/storage/indexed-db";
import {
  createLinkedFiles,
  createPlaceMemory,
  type PlacesBridge,
} from "@app/platform/storage/linked-files";
import { createPrivateFolder } from "@app/platform/storage/private-folder";
import type { VoiceBridge } from "@app/platform/voice/android";
import { createLateVoice } from "@app/platform/voice/late";
import { createWebWindow } from "@app/platform/window/web";
import { colourSystemBars } from "./android-bars.ts";
import { followReader, returnToScreens, type ReturnBridge } from "./android-return.ts";
import { followStart } from "./android-start.ts";
import type { CarBridge } from "./android-car.ts";
import type { WidgetBridge } from "./android-widget.ts";
import { GOOGLE_APP } from "./server.ts";
import { createMendingFiles } from "./shell/import/index.ts";
import { showApp } from "./show-app.tsx";
import { startApp } from "./start-app.ts";

// The way from the pages to Kotlin. Capacitor puts it into the page before the first script. The same pages in a browser have none.
const { Capacitor: bridge } = globalThis as {
  readonly Capacitor?: FilesBridge &
    FolderBridge &
    SaveBridge &
    IdentityBridge &
    KeysBridge &
    MediaBridge &
    CopyBridge &
    PlacesBridge &
    ReminderBridge &
    ReturnBridge &
    WidgetBridge &
    CarBridge &
    BringBridge &
    VoiceBridge;
};

/** The first screen and the hedgehog on it are drawn by then. */
const QUIET_AFTER_MS = 5000;

// Before anything is waited for: the page is already there, with the hedgehog that begins the app.
if (bridge) {
  colourSystemBars(bridge);
  followStart(bridge);
}

/** Books and covers. A cover that went with an emptied web view is read from its book again. */
const mending = createMendingFiles(
  createLinkedFiles({
    copies: createPrivateFolder(),
    openPlace,
    memory: createPlaceMemory(bridge),
  }),
);

const app = await startApp({
  files: bridge ? createAndroidFiles(bridge) : createWebFiles(),
  identity: createLateIdentity(async () =>
    bridge
      ? (await import("@app/platform/identity/android")).createAndroidIdentity(bridge, GOOGLE_APP)
      : (await import("@app/platform/identity/web")).createWebIdentity(GOOGLE_APP),
  ),
  keys: bridge ? createAndroidKeys(bridge, createWebKeys()) : createWebKeys(),
  media: bridge ? createAndroidMedia(bridge) : createWebMedia(),
  net: createLateNet(
    async () => {
      const web = (await import("@app/platform/net/web")).createWebNet();
      if (!bridge) return web;
      return (await import("@app/platform/net/android")).createAndroidNet(bridge, web);
    },
    { bringsFromAnywhere: bridge !== undefined },
  ),
  reminder: bridge ? createAndroidReminder(bridge) : createNoReminder(),
  storedFiles: mending.files,
  storage: bridge ? createAndroidStorage(bridge) : createIndexedDbStorage(),
  voice: createLateVoice(async () => {
    const [{ joinVoices }, { readAppFiles }, { createOwnVoices }] = await Promise.all([
      import("@app/platform/voice/joined"),
      import("@app/platform/voice/app-files"),
      import("./own-voices.ts"),
    ]);
    const device = bridge
      ? (await import("@app/platform/voice/android")).createAndroidVoice(bridge)
      : (await import("@app/platform/voice/web")).createWebVoice();
    return joinVoices(
      device,
      createOwnVoices((files) => readAppFiles(files, "/voices/")),
    );
  }),
  window: createWebWindow(),
});
mending.begin(app.registry.contextOf("shell.import"));
if (bridge) await returnToScreens(bridge, app.registry);
const words = await showApp(app);
if (bridge) {
  followReader(bridge, app.registry);
  setTimeout(() => {
    import("./android-widget.ts")
      .then(({ followWidget }) => followWidget(bridge, app.registry, words))
      .catch((cause: unknown) => {
        console.warn("The widget keeps what it shows:", cause);
      });
    import("./android-car.ts")
      .then(({ followCar }) => followCar(bridge, app.registry, words))
      .catch((cause: unknown) => {
        console.warn("A car finds no recordings:", cause);
      });
    import("./android-reminder.ts")
      .then(({ followReminders }) => followReminders(app.registry, words))
      .catch((cause: unknown) => {
        console.warn("The phone keeps the reminders that it has:", cause);
      });
  }, QUIET_AFTER_MS);
}
