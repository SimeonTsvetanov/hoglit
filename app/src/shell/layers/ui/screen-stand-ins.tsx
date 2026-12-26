// What stands in the place of a screen that is not there: while it loads, and when it did not open. Both have the frame
// of a screen, because the reader has to be able to close them: an installed app on an iPhone has no Back button.
import { type CSSProperties, type ReactNode, useEffect } from "react";
import { dropCover } from "../../motion/index.ts";
import { useWords } from "../../words/index.ts";
import { layersWords } from "../words.ts";
import { Screen } from "./screen.tsx";

interface StandInProps {
  /** Keeps it on one page. A book gets both and leaves the hinge free by itself; a stand-in knows of no hinge. */
  readonly place: CSSProperties;
}

/** Stands there while a screen loads. The styles show it only after a moment, so that a quick one does not flicker. */
export function LoadingScreen({ place }: StandInProps): ReactNode {
  const say = useWords(layersWords);
  return (
    <div className="stand-in loading-screen" style={place} aria-busy="true">
      <Screen title={say("loading")}>{null}</Screen>
    </div>
  );
}

/** Puts the note of a failure into the frame of a screen. */
export function FailedScreen({
  place,
  children,
}: StandInProps & { readonly children: ReactNode }): ReactNode {
  const say = useWords(layersWords);
  // The cover of a book may still be on its way to this screen, and would lie over the note.
  useEffect(dropCover, []);
  return (
    <div className="stand-in" style={place}>
      <Screen title={say("notOpened")}>{children}</Screen>
    </div>
  );
}
