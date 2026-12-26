// What the page and the worker say to each other. The page asks one thing after the other, and the worker answers in the same order.
import type { Bytes, Result } from "@app/core/contracts";

/** What the page asks. */
export type UnpackOrder =
  /** Make room for an archive of so many bytes. */
  | { readonly kind: "begin"; readonly size: number }
  /** Keep this piece of it. */
  | { readonly kind: "piece"; readonly at: number; readonly bytes: Bytes }
  /** All pieces are there: list the files. */
  | { readonly kind: "list" }
  | { readonly kind: "read"; readonly path: string };

/** What the worker answers: the paths to `list`, the bytes to `read`, and nothing to the others. */
export type UnpackAnswer = Result<{
  readonly paths?: readonly string[];
  readonly bytes?: Bytes;
}>;
