// The picture of a find. All of them are parts of one file.
import type { FindCode } from "@app/core/companion";
import type { ReactNode } from "react";
import type { Box } from "../room/places.ts";
import FIND_PICTURES from "./finds.svg";
import "./find-icon.css";

/** Draws a find into a drawing, as large as its box. */
export function Find({ of, box }: { readonly of: FindCode; readonly box: Box }): ReactNode {
  return <use href={`${FIND_PICTURES}#${of}`} {...box} />;
}

interface FindIconProps {
  readonly of: FindCode;
  /** `false` shows only its shape: it was not found yet. */
  readonly isFound?: boolean;
}

/** Draws a find beside words, which say what it is. */
export function FindIcon({ of, isFound = true }: FindIconProps): ReactNode {
  return (
    <svg className="find-icon" viewBox="0 0 48 48" data-found={isFound} aria-hidden="true">
      <Find of={of} box={{ x: 0, y: 0, width: 48, height: 48 }} />
    </svg>
  );
}
