// The hedgehog that looks for something with its glass, beside what a search answers. Another module draws it.
import type { ReactNode } from "react";
import { useRunningModules } from "../../registry/index.ts";
import type { SeekerProps } from "../feature.ts";
import { Part } from "./part.tsx";

/**
 * Draws it, or nothing in a build without the hedgehog. The words beside it say everything: it is only for the eye.
 *
 * @example
 * <Seeker doing={isReady ? "found" : "looking"} lookedFor={word} />
 */
export function Seeker(given: Omit<SeekerProps, "context">): ReactNode {
  return useRunningModules().map((of) => {
    const load = "slots" in of ? of.slots["app.seeker"] : undefined;
    return (
      load && (
        <div key={of.id} className="seeker" aria-hidden="true">
          <Part of={of} load={load} given={given} whileLoading={null} frameNote={() => null} />
        </div>
      )
    );
  });
}
