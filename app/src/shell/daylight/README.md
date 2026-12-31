# shell.daylight

## What it is for
The real part of the day where the reader is, from the clock, the date and the time zone of the device. The location is
never asked for: the city that names the time zone tells roughly where the sun is. The look follows it, and later the
window in the hedgehog's room.

## Its door
`app/src/shell/daylight/index.ts`.
- `daylightAt(moment)`: the `Daylight`. That is the `PartOfDay` (day, sunset or night), the darkness from 0 to 1,
  and the `Sun`: how high it stands and how far the Earth has turned since noon (its hour angle, not a compass
  direction). It only calculates: the clock comes as an argument.
- `readMoment()`: reads clock and time zone, a `Moment` of `core.sessions`. `momentOf(day, minutes)`: the moment at which the clock of the reader shows that.
- `followDaylight(onDaylight)`: tells the daylight at once, every minute, and when the page comes back into view. Hidden, it
  has no timer.
- `seasonAt(moment)`: the `Season`, half a year ahead south of the equator and always summer in the tropics.
- `shellDaylight`: the manifest.

## Hears and sends
Nothing.

## Data it owns
None stored. `zone-coordinates.json`: latitude and longitude of 437 time zones, from the tz database (public domain).

## Switches
None: the look needs it. A reader who wants one look for ever chooses it (W1-41).

## How to extend it
**How exact it is.** Within half an hour, for the city of the zone, up to about 60° of latitude; nearer to the poles it
can be two hours. Elsewhere in a wide zone it can be more too: all of China has one. It is good enough for a look and a
window, and not for a sentence such as "the sun sets at 17:04".
**A new time zone.** A line in `zone-coordinates.json`, under its part of the world. A test compares the file with the zones that Node knows.
A name that is missing gets the sun of the equator.
**Another part of the day,** such as a sunrise with its own colours: `PartOfDay` and the limits in `daylight-at.ts`. The
compiler then asks `shell.look` for its look.

## How to remove it
It cannot be removed while Automatic is the look of a reader who has chosen nothing.
