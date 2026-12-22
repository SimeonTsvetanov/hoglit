// The root entry of platform, from before platform had modules. A platform module has its own named entry in the
// package's `exports` map ("@app/platform/storage"); nothing new is added here.
// TODO(T-11): remove this file and its entry, when app/src/main.web.ts no longer shows the layers.
import type { LayerName } from "@app/core";

/** Stands for the platform layer in the placeholder of the web app. */
export const PLATFORM_LAYER: LayerName = "platform";
