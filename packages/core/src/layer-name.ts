// The six layers, named as in docs/GLOSSARY.md and in every module id ("engine.epub", "feature.library").
// The folders are plural (packages/engines, app/src/features); the layer word is singular.

/** Names one layer of the repository. */
export type LayerName = "core" | "platform" | "engine" | "shell" | "feature" | "edge";
