// The composition root of the Android app. It chooses the bodies and does nothing else. `vite build --mode android` starts it.
//
// What the reader keeps lies in the web view of the app itself. No browser has it, and it goes only with the app. Books can stay in
// a folder of the phone.
import {
  createAndroidFiles,
  type FilesBridge,
  type FolderBridge,
  type SaveBridge,
  openPlace,
} from "@app/platform/files/android";
import { createWebFiles } from "@app/platform/files/web";
import { createAndroidKeys, type KeysBridge } from "@app/platform/keys/android";
import { createWebKeys } from "@app/platform/keys/web";
import { createAndroidMedia, type MediaBridge } from "@app/platform/media/android";
import { createWebMedia } from "@app/platform/media/web";
import { createIndexedDbStorage } from "@app/platform/storage/indexed-db";
import { createLinkedFiles } from "@app/platform/storage/linked-files";
import { createPrivateFolder } from "@app/platform/storage/private-folder";
import type { VoiceBridge } from "@app/platform/voice/android";
import { createLateVoice } from "@app/platform/voice/late";
import { createWebWindow } from "@app/platform/window/web";
import { colourSystemBars } from "./android-bars.ts";
import { showApp } from "./show-app.tsx";
import { startApp } from "./start-app.ts";

// The way from the pages to Kotlin. Capacitor puts it into the page before the first script. The same pages in a browser have none.
const { Capacitor: bridge } = globalThis as {
  readonly Capacitor?: FilesBridge &
    FolderBridge &
    SaveBridge &
    KeysBridge &
    MediaBridge &
    VoiceBridge;
};

await showApp(
  await startApp({
    files: bridge ? createAndroidFiles(bridge) : createWebFiles(),
    keys: bridge ? createAndroidKeys(bridge, createWebKeys()) : createWebKeys(),
    media: bridge ? createAndroidMedia(bridge) : createWebMedia(),
    storedFiles: createLinkedFiles({ copies: createPrivateFolder(), openPlace }),
    storage: createIndexedDbStorage(),
    voice: createLateVoice(async () =>
      bridge
        ? (await import("@app/platform/voice/android")).createAndroidVoice(bridge)
        : (await import("@app/platform/voice/web")).createWebVoice(),
    ),
    window: createWebWindow(),
  }),
);
if (bridge) colourSystemBars(bridge);
