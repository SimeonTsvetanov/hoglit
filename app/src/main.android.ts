// The composition root of the Android app. It chooses the bodies and does nothing else.
// No page starts it yet: how the Android build will choose it is in docs/DECISIONS.md, 2026-12-23, T-11.
import { createMemoryStorage } from "@app/platform/storage/memory";
import { startApp } from "./start-app.ts";

// TODO(T-22): the first Android bodies. This one forgets everything when the app closes.
// TODO(T-15): hand the started app to the screens. The first screen tells the reader what is in `failures` (T-16).
await startApp({ storage: createMemoryStorage() });
