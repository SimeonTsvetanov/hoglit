// The composition root of the web app, started by app/index.html. It chooses the bodies and does nothing else.
import { createWebFiles } from "@app/platform/files/web";
import { createIndexedDbStorage } from "@app/platform/storage/indexed-db";
import { createPrivateFolder } from "@app/platform/storage/private-folder";
import { createWebWindow } from "@app/platform/window/web";
import { showApp } from "./show-app.tsx";
import { startApp } from "./start-app.ts";

await showApp(
  await startApp({
    files: createWebFiles(),
    storedFiles: createPrivateFolder(),
    storage: createIndexedDbStorage(),
    window: createWebWindow(),
  }),
);

// Last, so that keeping the files for later never delays the first screen; and only in the built app, because while
// developing a kept copy would hide every change. A browser without service workers, or a page without https, has none.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  try {
    await navigator.serviceWorker.register("/service-worker.js");
  } catch (cause: unknown) {
    // because the app works without it as long as there is a connection, so the reader is not disturbed
    const next =
      "Look for /service-worker.js in the network panel: is it there, and is it a script?";
    console.error(`The app does not open without a connection yet. ${next}`, cause);
  }
}
