// The composition root of the Android app. It chooses the bodies and does nothing else.
// No page starts it yet: how the Android build will choose it is in docs/DECISIONS.md, 2026-12-23, T-11.
import { createMemoryStorage } from "@app/platform/storage/memory";
import { createWebWindow } from "@app/platform/window/web";
import { showApp } from "./show-app.tsx";
import { startApp } from "./start-app.ts";

// TODO(T-22): the first Android bodies. This one forgets everything when the app closes.
await showApp(await startApp({ storage: createMemoryStorage(), window: createWebWindow() }));
