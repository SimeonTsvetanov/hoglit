// The composition root of the Android app. It chooses the bodies and does nothing else. `vite build --mode android` starts it.
//
// What the reader keeps lies in the web view of the app itself. No browser has it, and it goes only with the app. A folder that
// the reader can choose comes with the Android body of `platform.files` (docs/WAVE-1.md, W1-53).
import { createWebFiles } from "@app/platform/files/web";
import { createWebKeys } from "@app/platform/keys/web";
import { createWebMedia } from "@app/platform/media/web";
import { createIndexedDbStorage } from "@app/platform/storage/indexed-db";
import { createPrivateFolder } from "@app/platform/storage/private-folder";
import { createWebWindow } from "@app/platform/window/web";
import { colourSystemBars } from "./android-bars.ts";
import { showApp } from "./show-app.tsx";
import { startApp } from "./start-app.ts";

await showApp(
  await startApp({
    files: createWebFiles(), // books from other apps: W1-53
    keys: createWebKeys(), // the volume keys: W1-53
    media: createWebMedia(), // the web view has no lock screen: docs/ARCHITECTURE.md §8
    storedFiles: createPrivateFolder(),
    storage: createIndexedDbStorage(),
    window: createWebWindow(),
  }),
);
colourSystemBars();
