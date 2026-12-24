// The composition root of the Android app. It chooses the bodies and does nothing else.
// No page starts it yet: how the Android build will choose it is in docs/DECISIONS.md, 2026-12-23, T-11.
import { createWebFiles } from "@app/platform/files/web";
import { createWebKeys } from "@app/platform/keys/web";
import { createWebMedia } from "@app/platform/media/web";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { createMemoryFiles } from "@app/platform/storage/memory-files";
import { createWebWindow } from "@app/platform/window/web";
import { showApp } from "./show-app.tsx";
import { startApp } from "./start-app.ts";

// TODO(T-22): the first Android bodies. The two that keep something forget it when the app closes.
await showApp(
  await startApp({
    files: createWebFiles(), // until W1-53
    keys: createWebKeys(), // the volume keys come with T-22
    media: createWebMedia(),
    storedFiles: createMemoryFiles(),
    storage: createMemoryStorage(),
    window: createWebWindow(),
  }),
);
