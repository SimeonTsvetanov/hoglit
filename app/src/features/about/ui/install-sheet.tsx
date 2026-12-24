// The sheet with the two steps, for a browser that installs an app only from its own menu.
import type { ReactNode } from "react";
import { Sheet } from "../../../shell/layers/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { aboutWords } from "../words.ts";
import { MenuPicture, PlusPicture, SharePicture } from "./step-pictures.tsx";
import "./about.css";

/** Safari on an iPhone and iPad. An iPad calls itself a Mac, and only it has a screen that takes fingers. */
function isOnApplePhone(): boolean {
  const { userAgent, maxTouchPoints } = navigator;
  return /iPhone|iPad/.test(userAgent) || (userAgent.includes("Macintosh") && maxTouchPoints > 1);
}

/** Shows where the button of the browser is, and what to choose there. */
export function InstallSheet(): ReactNode {
  const say = useWords(aboutWords);
  const isApple = isOnApplePhone();
  return (
    <Sheet title={say("install.title")}>
      <ol className="about-steps">
        <li>
          {isApple ? <SharePicture /> : <MenuPicture />}
          <p>{say(isApple ? "install.share" : "install.menu")}</p>
        </li>
        <li>
          <PlusPicture />
          <p>{say(isApple ? "install.addApple" : "install.add")}</p>
        </li>
      </ol>
      <p className="about-hint">{say("install.missing")}</p>
    </Sheet>
  );
}
