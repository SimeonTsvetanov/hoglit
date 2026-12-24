// The door of engine.pages, imported as "@app/engines/pages". The app loads it with its first screen, because the manifest
// stands here, so the copied engine may not come with it: open-chapter.ts, which imports it, is reached only by the
// `import()` in page-renderer.ts.
export { enginePages } from "./module.ts";
export { pageRenderer } from "./page-renderer.ts";
export type { PagesSoFar } from "./open-chapter.ts";
