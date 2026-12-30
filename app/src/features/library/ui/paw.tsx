// The sign of a book that was read, and what a reader gives it: a paw of the hedgehog.
import type { ReactNode } from "react";
import "./paw.css";

/** Draws it as large as the box around it, in the colour of the words there. It says nothing by itself. */
export function Paw(): ReactNode {
  return (
    <svg className="library-paw" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 12a5 4.2 0 1 1 0 8.4a5 4.2 0 1 1 0-8.4zM3.4 11a2.2 2.2 0 1 1 4.4 0a2.2 2.2 0 1 1-4.4 0zM7.3 7a2.3 2.3 0 1 1 4.6 0a2.3 2.3 0 1 1-4.6 0zM12.1 7a2.3 2.3 0 1 1 4.6 0a2.3 2.3 0 1 1-4.6 0zM16.2 11a2.2 2.2 0 1 1 4.4 0a2.2 2.2 0 1 1-4.4 0z" />
    </svg>
  );
}
