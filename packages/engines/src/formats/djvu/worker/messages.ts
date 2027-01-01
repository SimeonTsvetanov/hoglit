// What the page of the app and the worker say to each other.
import type { Bytes, PageRoom, Result } from "@app/core/contracts";
import type { Chunk } from "../document/read-chunks.ts";

/** A page to draw, with everything that it has in common with others. */
export interface DrawOrder {
  readonly chunks: readonly Chunk[];
  readonly room: PageRoom;
}

/** The picture, as a PNG. */
export type DrawAnswer = Result<Bytes>;
