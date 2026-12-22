// The door of edge, the one server program. It imports core only.
// TODO(T-21): the Worker with its first checked route replaces this placeholder.
import type { LayerName } from "@app/core";

/** Stands for the edge layer until the Worker exists. */
export const EDGE_LAYER: LayerName = "edge";
