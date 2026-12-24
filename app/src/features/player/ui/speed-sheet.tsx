// The sheet "Speed": how fast the voice speaks. Its pitch stays.
import { SPEEDS } from "@app/engines/player";
import type { ReactNode } from "react";
import { Sheet } from "../../../shell/layers/index.ts";
import { Button } from "../../../shell/look/index.ts";
import { useLanguage, useWords } from "../../../shell/words/index.ts";
import type { Listening } from "../listening.ts";
import { useListeningView, useOpenRecording } from "../now-listening.ts";
import { playerWords } from "../words.ts";
import { writeSpeed } from "../write-time.ts";
import "./choices.css";

/** The speeds that one press gives. */
const USUAL_SPEEDS = [0.75, 1, 1.25, 1.5, 1.75, 2] as const;
/** How far the buttons with minus and plus go. */
const STEP = 0.05;

/** Changes the speed of the open recording, which is heard at once. */
export function SpeedSheet(): ReactNode {
  const say = useWords(playerWords);
  const listening = useOpenRecording();
  return (
    <Sheet title={say("speed")}>
      {listening === undefined ? (
        <p>{say("nothingOpen")}</p>
      ) : (
        <SpeedChoices listening={listening} />
      )}
    </Sheet>
  );
}

function SpeedChoices({ listening }: { readonly listening: Listening }): ReactNode {
  const say = useWords(playerWords);
  const [language] = useLanguage();
  const { speed } = useListeningView(listening);
  // Rounded, because 1.1 + 0.05 is not quite 1.15 in a computer.
  const change = (by: number): void => {
    listening.setSpeed(Math.round((speed + by) * 100) / 100);
  };
  return (
    <div className="player-choices">
      <div className="player-steps" role="group" aria-label={say("speed")}>
        <Button
          aria-label={say("speed.slower")}
          aria-disabled={speed <= SPEEDS.least}
          onClick={() => {
            change(-STEP);
          }}
        >
          <span aria-hidden="true">−</span>
        </Button>
        {/* A screen reader says the new speed after a press, because the focus stays on the button. */}
        <span className="player-steps-value" role="status">
          {writeSpeed(speed, language)}
        </span>
        <Button
          aria-label={say("speed.faster")}
          aria-disabled={speed >= SPEEDS.most}
          onClick={() => {
            change(STEP);
          }}
        >
          <span aria-hidden="true">+</span>
        </Button>
      </div>
      <div className="player-choice-grid">
        {USUAL_SPEEDS.map((usual) => (
          <Button
            key={usual}
            aria-pressed={usual === speed}
            onClick={() => {
              listening.setSpeed(usual);
            }}
          >
            {writeSpeed(usual, language)}
          </Button>
        ))}
      </div>
    </div>
  );
}
