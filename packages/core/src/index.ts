// The root entry of core, from before core had modules. A core module has its own named entry in the package's
// `exports` map ("@app/core/contracts"); new code imports from there, and nothing new is added here.
export { clamp } from "./clamp.ts";
// Kept for the placeholder files of platform, engines, edge and app, which their own tasks replace.
export type { LayerName } from "./contracts/index.ts";
