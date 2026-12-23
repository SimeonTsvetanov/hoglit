// The composition root of the web app, started by app/index.html. It chooses the bodies and does nothing else.
import { createMemoryStorage } from "@app/platform/storage/memory";
import { startApp } from "./start-app.ts";

// TODO(T-24): the body over IndexedDB. This one forgets everything when the page closes.
// TODO(T-15): hand the started app to the screens. The first screen tells the reader what is in `failures` (T-16).
await startApp({ storage: createMemoryStorage() });
