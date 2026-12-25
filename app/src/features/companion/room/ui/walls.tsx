// The drawings of the two walls, with what hangs on them.
import type { ReactNode } from "react";
import type { RoomView } from "../camera.ts";
import type { Wall } from "../places.ts";
import type { RoomFacts } from "../room-facts.ts";
import type { RoomLight } from "../room-light.ts";
import { Spines, YearCovers } from "./drawings/books.tsx";
import { MonthOnWall } from "./drawings/calendar.tsx";
import { Hands, LevelArrow } from "./drawings/measures.tsx";
import { Picture } from "./drawings/picture.tsx";
import { Shade } from "./drawings/shade.tsx";
import { Outside } from "./drawings/window.tsx";
import type { RoomTime } from "./use-room-light.ts";
import { OnWall } from "./wall.tsx";

const WALL = "0 0 352 336";

interface WallsProps {
  readonly view: RoomView["wall"];
  readonly facts: RoomFacts;
  readonly time: RoomTime;
}

/** The board of the year and the calendar, and before them the bookcase. */
export function LeftWall({ view, facts, time }: WallsProps): ReactNode {
  const { light } = time;
  return (
    <OnWall wall="leftWall" view={view}>
      <Paper wall="leftWall" light={light}>
        <YearCovers finished={facts.year.finished} />
        <MonthOnWall today={facts.today} days={facts.month.days} />
      </Paper>
      <div className="room-bookcase">
        <svg className="room-drawing" viewBox={WALL} aria-hidden="true">
          <Shade darkness={light.darkness}>
            <Picture of="bookcase" />
            <Spines spines={facts.shelf.spines} />
          </Shade>
        </svg>
      </div>
    </OnWall>
  );
}

/** The clock, the window and the ruler. */
export function RightWall({ view, facts, time }: WallsProps): ReactNode {
  const { light, hours, minutes, moonPhase } = time;
  return (
    <OnWall wall="rightWall" view={view}>
      <Paper
        wall="rightWall"
        light={light}
        shining={<Outside light={light} moonPhase={moonPhase} />}
      >
        <Hands hours={hours} minutes={minutes} />
        <LevelArrow level={facts.growth.level} />
      </Paper>
    </OnWall>
  );
}

interface PaperProps {
  readonly wall: Wall;
  readonly light: Pick<RoomLight, "darkness" | "lamps">;
  /** What shines by itself, so that the evening does not reach it. */
  readonly shining?: ReactNode;
  /** What the reading draws onto the wall. */
  readonly children: ReactNode;
}

function Paper({ wall, light: { darkness, lamps }, shining, children }: PaperProps): ReactNode {
  return (
    <>
      <svg className="room-drawing room-beyond" viewBox={WALL} aria-hidden="true">
        <Shade darkness={darkness}>
          <Picture of={wall === "leftWall" ? "leftBeyond" : "rightBeyond"} />
        </Shade>
      </svg>
      <svg className="room-drawing" viewBox={WALL} aria-hidden="true">
        <Shade darkness={darkness}>
          <Picture of={wall === "leftWall" ? "leftFurther" : "rightFurther"} />
          <Picture of={wall} />
          {children}
        </Shade>
        <g opacity={lamps}>
          <Picture of="wallGlow" />
        </g>
        {shining}
      </svg>
    </>
  );
}
