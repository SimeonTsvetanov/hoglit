// A made-up screen in a file of its own, so that a test can hold the file back or lose it on the way.
import type { ReactNode } from "react";
import { useCurrentScreen } from "../current-screen.ts";
import { Screen } from "../ui/screen.tsx";

/** Shows its name. */
export function LateScreen(): ReactNode {
  return (
    <Screen title={useCurrentScreen().name}>
      <p>here now</p>
    </Screen>
  );
}
