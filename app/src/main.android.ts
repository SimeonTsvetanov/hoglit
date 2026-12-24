// The composition root of the Android app. It chooses the bodies and does nothing else.
// No page starts it yet: how the Android build will choose it is in docs/DECISIONS.md, 2026-12-23, T-11.
import { createWebFiles } from "@app/platform/files/web";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { createWebWindow } from "@app/platform/window/web";
import { showApp } from "./show-app.tsx";
import { startApp } from "./start-app.ts";

await showApp(
  await startApp({
    files: createWebFiles(), // until W1-53
    // TODO(T-22): the first Android body. This one forgets everything when the app closes.
    storage: createMemoryStorage(),
    window: createWebWindow(),
  }),
);
