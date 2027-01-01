// The composition root of the web app, started by app/index.html. It chooses the bodies and does nothing else.
import { createWebFiles } from "@app/platform/files/web";
import { createLateIdentity } from "@app/platform/identity/late";
import { createWebKeys } from "@app/platform/keys/web";
import { createWebMedia } from "@app/platform/media/web";
import { createLateNet } from "@app/platform/net/late";
import { createNoReminder } from "@app/platform/reminder/web";
import { createIndexedDbStorage } from "@app/platform/storage/indexed-db";
import { createPrivateFolder } from "@app/platform/storage/private-folder";
import { createLateVoice } from "@app/platform/voice/late";
import { keepFullScreen } from "@app/platform/window/full-screen";
import { createWebWindow } from "@app/platform/window/web";
import { isInstalled } from "./shell/import/index.ts";
import { createAppVersions, followInstall } from "./shell/layers/index.ts";
import { GOOGLE_APP } from "./server.ts";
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
keepFullScreen();

const net = createLateNet(async () => (await import("@app/platform/net/web")).createWebNet());

await showApp(
  await startApp({
    files: createWebFiles(SHARED_FILES),
    identity: createLateIdentity(async () =>
      (await import("@app/platform/identity/web")).createWebIdentity(GOOGLE_APP),
    ),
    keys: createWebKeys(),
    media: createWebMedia(),
    net,
    reminder: createNoReminder(),
    storedFiles: createPrivateFolder(),
    storage: createIndexedDbStorage(),
    voice: createLateVoice(async () => {
      const [{ createWebVoice }, { joinVoices }, { keepFiles }, { createOwnVoices }] =
        await Promise.all([
          import("@app/platform/voice/web"),
          import("@app/platform/voice/joined"),
          import("@app/platform/voice/kept-files"),
          import("./own-voices.ts"),
        ]);
      const own = createOwnVoices((files) =>
        keepFiles(files, { folder: "/voices/", bringFile: net.bring }),
      );
      return joinVoices(createWebVoice(), own);
    }),
    window: createWebWindow(),
  }),
  versions,
);

// Last, so that keeping the files for later never delays the first screen.
await versions?.keep();
