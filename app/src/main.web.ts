// The composition root of the web app, started by app/index.html. It chooses the bodies and does nothing else.
import { createWebFiles } from "@app/platform/files/web";
import { createWebKeys } from "@app/platform/keys/web";
import { createWebMedia } from "@app/platform/media/web";
import { createIndexedDbStorage } from "@app/platform/storage/indexed-db";
import { createPrivateFolder } from "@app/platform/storage/private-folder";
import { createLateVoice } from "@app/platform/voice/late";
import { createWebWindow } from "@app/platform/window/web";
import { isInstalled } from "./shell/import/index.ts";
import { createAppVersions, followInstall } from "./shell/layers/index.ts";
import { SHARED_FILES } from "./shared-files.ts";
import { showApp } from "./show-app.tsx";
import { startApp } from "./start-app.ts";
import { VERSION_MESSAGES } from "./version-messages.ts";

// Before anything is waited for, as `createAppVersions` asks. Only in the built app, because while developing a kept copy
// would hide every change. A browser without service workers, or a page without https, has none.
const versions =
  import.meta.env.PROD && "serviceWorker" in navigator
    ? createAppVersions({
        workers: navigator.serviceWorker,
        document,
        createFileObserver: (onFiles) => new PerformanceObserver(onFiles),
        location: window.location,
        now: Date.now,
        messages: VERSION_MESSAGES,
      })
    : undefined;

followInstall(isInstalled);

await showApp(
  await startApp({
    files: createWebFiles(SHARED_FILES),
    keys: createWebKeys(),
    media: createWebMedia(),
    storedFiles: createPrivateFolder(),
    storage: createIndexedDbStorage(),
    voice: createLateVoice(async () => (await import("@app/platform/voice/web")).createWebVoice()),
    window: createWebWindow(),
  }),
  versions,
);

// Last, so that keeping the files for later never delays the first screen.
await versions?.keep();
