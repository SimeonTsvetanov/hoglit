// The drawings of the two walls, with what hangs on them.
import type { ReactNode } from "react";
import { GuestAtWindow } from "../../guests/guest-at-window.tsx";
import type { Arrangement } from "../arrangement.ts";
import type { RoomView } from "../camera.ts";
import type { GiftPlace } from "../gift-places.ts";
import type { Wall } from "../places.ts";
import type { RoomFacts } from "../room-facts.ts";
import type { RoomLight } from "../room-light.ts";
import { Spines } from "./drawings/books.tsx";
import { MonthOnWall } from "./drawings/calendar.tsx";
import { Hands, LevelArrow } from "./drawings/measures.tsx";
import { Picture } from "./drawings/picture.tsx";
import { Shade } from "./drawings/shade.tsx";
import { Outside } from "./drawings/window.tsx";
import type { RoomTime } from "./use-room-light.ts";
import { GiftsInPlace } from "./gifts-in-place.tsx";
import { OnWall } from "./wall.tsx";

const WALL = "0 0 352 336";

interface WallsProps {
  readonly view: RoomView["wall"];
  readonly facts: RoomFacts;
  readonly time: RoomTime;
  readonly placed: Arrangement["placed"];
}

const ON_LEFT_WALL: readonly GiftPlace[] = [
  "shelf-1",
  "shelf-2",
  "shelf-3",
  "shelf-4",
  "shelf-5",
  "shelf-6",
  "left-wall-1",
  "left-wall-2",
  "left-wall-3",
  "left-wall-4",
];
const ON_BOOKCASE: readonly GiftPlace[] = ["bookcase-1", "bookcase-3", "bookcase-2"];
const ON_RIGHT_WALL: readonly GiftPlace[] = [
  "right-wall-1",
  "right-wall-2",
  "right-wall-3",
  "right-wall-4",
  "right-wall-5",
  "right-wall-6",
  "right-wall-7",
  "right-wall-8",
  "sill",
];

/** The calendar and the shelf with gifts, and before them the bookcase. */
export function LeftWall({ view, facts, time, placed }: WallsProps): ReactNode {
  const { light } = time;
  return (
    <OnWall wall="leftWall" view={view}>
      <Paper
        wall="leftWall"
        light={light}
        before={<GiftsInPlace placed={placed} places={ON_LEFT_WALL} light={light} />}
      >
        <MonthOnWall today={facts.today} days={facts.month.days} />
      </Paper>
      {/* What stands on the bookcase stands on the floor of the picture, and is seen here only while the wall is turned. */}
      <svg className="room-drawing room-beyond" viewBox={WALL} aria-hidden="true">
        <GiftsInPlace placed={placed} places={ON_BOOKCASE} light={light} isTurned />
      </svg>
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
export function RightWall({ view, facts, time, placed }: WallsProps): ReactNode {
  const { light, hours, minutes, moonPhase, season } = time;
  return (
    <OnWall wall="rightWall" view={view}>
      <Paper
        wall="rightWall"
        light={light}
        before={
          <>
            <Outside light={light} moonPhase={moonPhase} season={season} />
            <GuestAtWindow who={facts.guests.here} light={light} />
            <GiftsInPlace placed={placed} places={ON_RIGHT_WALL} light={light} />
          </>
        }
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
  /** What is drawn over it. The evening of the wall does not reach it: it shines by itself, or brings its own. */
  readonly before: ReactNode;
  /** What the reading draws onto the wall. */
  readonly children: ReactNode;
}

function Paper({ wall, light: { darkness, lamps }, before, children }: PaperProps): ReactNode {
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
        {before}
      </svg>
    </>
  );
}
