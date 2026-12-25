// The picture of a guest. All of them are parts of one file, and lean on their lower edge as on a window sill.
import type { VisitorCode } from "@app/core/companion";
import type { ReactNode } from "react";
import type { Box } from "../room/places.ts";
import GUEST_PICTURES from "./guests.svg";
import "./guest-icon.css";

/** Draws a guest into a drawing, as large as its box. */
export function Guest({ of, box }: { readonly of: VisitorCode; readonly box: Box }): ReactNode {
  return <use href={`${GUEST_PICTURES}#${of}`} {...box} />;
}

interface GuestIconProps {
  readonly of: VisitorCode;
  /** `false` shows only its shape: it has not been here yet. */
  readonly hasCome: boolean;
}

/** Draws a guest beside words, which say who it is. */
export function GuestIcon({ of, hasCome }: GuestIconProps): ReactNode {
  return (
    <svg className="guest-icon" viewBox="0 0 64 64" data-come={hasCome} aria-hidden="true">
      <Guest of={of} box={{ x: 0, y: 0, width: 64, height: 64 }} />
    </svg>
  );
}
