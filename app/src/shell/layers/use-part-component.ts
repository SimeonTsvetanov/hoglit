// Loads the component of a part, together with the words it speaks.
import type { LoadPart } from "@app/core/contracts";
import { type ComponentType, useEffect, useState } from "react";
import type { AppModule } from "../registry/index.ts";
import { useAppWords } from "../words/index.ts";
import type { PartProps } from "./feature.ts";

/** Which part to draw. */
export interface PartToDraw {
  /** The module it belongs to. */
  readonly of: AppModule;
  /** Its loader, straight from the manifest: the same function each time, because what it loads is kept under it. */
  readonly load: LoadPart;
}

type PartComponent = ComponentType<PartProps>;

/** Where the loading of a part stands. */
interface Loading {
  /** Kept in an object: React would call a bare component that is given to `useState`. */
  readonly component?: PartComponent;
  readonly failure?: { readonly cause: unknown };
}

/** What has loaded before, so that a part which is drawn again is there at once. */
const loaded = new WeakMap<LoadPart, Loading>();

/**
 * Returns the component of a part, or `undefined` until its code and its words are there. The code is asked for when the
 * part is first drawn. A failed load is tried again when the part is drawn anew, and so is the part of another module:
 * `Part` gives each a key of its own.
 *
 * @remarks
 * Not with `use` and `<Suspense>`: after React has drawn the stand-in of a `Suspense`, it holds back the real thing for
 * 300 ms. Measured on 2026-12-23 with React 19.3.1: each first opening of a screen took 310 ms, and takes 30 this way.
 *
 * @throws What the loader threw, while drawing: so a part that did not load and one that cannot be drawn are caught in
 * the same place.
 */
export function usePartComponent({ of, load }: PartToDraw): PartComponent | undefined {
  const words = useAppWords();
  const [loading, setLoading] = useState<Loading>(() => loaded.get(load) ?? {});
  const isThere = loading.component !== undefined;
  const { words: files } = of;
  const shared = "sharedWords" in of ? of.sharedWords : undefined;
  useEffect(() => {
    if (isThere) return;
    // Side by side, so that neither waits for the other.
    const texts = [...(files ? [files] : []), ...(shared ?? [])];
    Promise.all([load(), ...texts.map((one) => words.load(one))]).then(
      ([part]) => {
        const ready: Loading = { component: part as PartComponent }; // because `Feature` has checked the slot
        loaded.set(load, ready);
        setLoading(ready);
      },
      (cause: unknown) => {
        setLoading({ failure: { cause } });
      },
    );
  }, [isThere, load, files, shared, words]);
  if (loading.failure !== undefined) throw loading.failure.cause;
  return loading.component;
}
