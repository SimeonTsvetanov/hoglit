// The time of the phone and the light that belongs to it, for the clock, the window and the lamps.
import type { Moment } from "@app/core/sessions";
import { useEffect, useState } from "react";
import {
  daylightAt,
  followDaylight,
  readMoment,
  type Season,
  seasonAt,
} from "../../../../shell/daylight/index.ts";
import { lightOf, moonPhaseAt, type RoomLight } from "../room-light.ts";

/** This moment as the room shows it. */
export interface RoomTime {
  readonly hours: number;
  readonly minutes: number;
  readonly partOfDay: "day" | "sunset" | "night";
  readonly season: Season;
  readonly light: RoomLight;
  readonly moonPhase: number;
}

function tellTime(moment: Moment): RoomTime {
  const { at, utcOffsetMinutes } = moment;
  const daylight = daylightAt(moment);
  // Moved by the zone, the clock of UTC shows what the phone shows.
  const local = new Date(at + utcOffsetMinutes * 60_000);
  return {
    hours: local.getUTCHours(),
    minutes: local.getUTCMinutes(),
    partOfDay: daylight.part,
    season: seasonAt(moment),
    light: lightOf(daylight),
    moonPhase: moonPhaseAt(at),
  };
}

/** Follows the clock of the phone: every minute, and when the app comes back into view. */
export function useRoomLight(): RoomTime {
  const [time, setTime] = useState(() => tellTime(readMoment()));
  useEffect(
    () =>
      followDaylight(() => {
        setTime(tellTime(readMoment()));
      }),
    [],
  );
  return time;
}
