// Whether the app has the whole screen, below the look.
import type { ModuleContext } from "@app/core/contracts";
import { type FullScreen, windowPort } from "@app/platform/window";
import { type ReactNode, useEffect, useId, useState, useSyncExternalStore } from "react";
import { Segments } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { settingsWords } from "../words.ts";

/** Draws the choice, or nothing where there is none: an app that has the whole screen by itself, and an iPhone. */
export function FullScreenChoice({ context }: { readonly context: ModuleContext }): ReactNode {
  const [screen, setScreen] = useState<FullScreen>();
  useEffect(() => {
    let isOver = false;
    const open = async (): Promise<void> => {
      try {
        const opened = await context.bodyOf(windowPort).openFullScreen();
        if (!isOver) setScreen(opened);
      } catch (cause: unknown) {
        console.warn("Nobody can say whether the app has the whole screen:", cause);
      }
    };
    void open();
    return () => {
      isOver = true;
    };
  }, [context]);
  return screen && <Choice screen={screen} />;
}

function Choice({ screen }: { readonly screen: FullScreen }): ReactNode {
  const say = useWords(settingsWords);
  const isOn = useSyncExternalStore(screen.subscribe, screen.isOn);
  const nameId = useId();
  return (
    <>
      <div className="settings-full-screen">
        <strong id={nameId}>{say("full.title")}</strong>
        <Segments
          labelledBy={nameId}
          choices={[
            { value: true, text: say("full.on") },
            { value: false, text: say("full.off") },
          ]}
          chosen={isOn}
          onChoose={(next) => void screen.turn(next)}
          isSmall
        />
      </div>
      <p className="settings-look-meaning">
        {say(screen.isKept ? "full.meaning" : "full.meaningInTab")}
      </p>
    </>
  );
}
