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
import { createLateNet } from "@app/platform/net/late";
import { type CopyBridge, createAndroidStorage } from "@app/platform/storage/android";
import { createIndexedDbStorage } from "@app/platform/storage/indexed-db";
import { createLinkedFiles } from "@app/platform/storage/linked-files";
import { createPrivateFolder } from "@app/platform/storage/private-folder";
import type { VoiceBridge } from "@app/platform/voice/android";
import { createLateVoice } from "@app/platform/voice/late";
import { createWebWindow } from "@app/platform/window/web";
import { colourSystemBars } from "./android-bars.ts";
import { rememberScreens, returnToScreens, type ReturnBridge } from "./android-return.ts";
import { followStart } from "./android-start.ts";
import { GOOGLE_APP } from "./server.ts";
import { mendCovers } from "./shell/import/index.ts";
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
    ReturnBridge &
    VoiceBridge;
};

// Before anything is waited for: the page is already there, with the hedgehog that begins the app.
if (bridge) {
  colourSystemBars(bridge);
  followStart(bridge);
}

/** The web view was emptied, and the records are back from their second copy. */
const losses = { hasFiles: false };
const noteLoss = (): void => {
  losses.hasFiles = true;
};

const app = await startApp({
  files: bridge ? createAndroidFiles(bridge) : createWebFiles(),
  identity: createLateIdentity(async () =>
    bridge
      ? (await import("@app/platform/identity/android")).createAndroidIdentity(bridge, GOOGLE_APP)
      : (await import("@app/platform/identity/web")).createWebIdentity(GOOGLE_APP),
  ),
  keys: bridge ? createAndroidKeys(bridge, createWebKeys()) : createWebKeys(),
  media: bridge ? createAndroidMedia(bridge) : createWebMedia(),
  net: createLateNet(async () => (await import("@app/platform/net/web")).createWebNet()),
  storedFiles: createLinkedFiles({ copies: createPrivateFolder(), openPlace }),
  storage: bridge ? createAndroidStorage(bridge, noteLoss) : createIndexedDbStorage(),
  voice: createLateVoice(async () =>
    bridge
      ? (await import("@app/platform/voice/android")).createAndroidVoice(bridge)
      : (await import("@app/platform/voice/web")).createWebVoice(),
  ),
  window: createWebWindow(),
});
if (bridge) await returnToScreens(bridge);
await showApp(app);
if (bridge) rememberScreens(bridge);
if (losses.hasFiles) void mendCovers(app.registry.contextOf("shell.import"));
