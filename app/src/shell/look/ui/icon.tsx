// The small line drawings beside words and in round buttons. All are drawn on a sheet of 24 by 24 with one line, so they fit together.
import type { ReactNode } from "react";

/** Those that several parts of the app need, or the first screen. They come with the first script, so a rare one does not stand here. */
const DRAWINGS = {
  close: "M6 6l12 12M18 6L6 18",
  play: "M8 5l12 7-12 7Z",
  pause: "M8 5v14M16 5v14",
  add: "M12 5v14M5 12h14",
  onward: "M9 5l7 7-7 7",
  back: "M15 5l-7 7 7 7",
  list: "M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5v.1M4.5 12v.1M4.5 17.5v.1",
  letter: "M3.5 6h17v12h-17zM4 6.5l8 6.5 8-6.5",
  shield: "M12 3.5l7.5 2.8v5.4c0 4.3-3 7.4-7.5 9-4.5-1.6-7.5-4.7-7.5-9V6.3zM8.8 12l2.3 2.3 4.2-4.4",
  info: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM12 11v5.5M12 7.6v.1",
  tick: "M5 13l5 5L19 7",
  menu: "M4 7h16M4 12h16M4 17h10",
  more: "M12 5.5v.01M12 12v.01M12 18.5v.01",
  headphones:
    "M4 15.5V12a8 8 0 0 1 16 0v3.5M4 14.5h3V20H5.5a1.5 1.5 0 0 1-1.5-1.5zM20 14.5h-3V20h1.5a1.5 1.5 0 0 0 1.5-1.5z",
  start: "M5 5v14M19 6l-9 6 9 6z",
  return: "M9 7l-5 5 5 5M4 12h10a5.5 5.5 0 0 1 5.5 5.5",
  finished: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM8 12.3l2.8 2.8L16 9.5",
  unfinished: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z",
  remove: "M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.8 13h9.4l.8-13M10.2 11v5.5M13.8 11v5.5",
  book: "M12 6.5C9.5 4.7 6.5 4.3 3 4.7v13.6c3.5-.4 6.5 0 9 1.8 2.5-1.8 5.5-2.2 9-1.8V4.7c-3.5-.4-6.5 0-9 1.8zM12 6.5v13.6",
  shelf: "M4 4v16M9 4v16M4 7h5M4 17h5M13.2 5.2l3.4-.9 4.1 15-3.4.9zM3 20h18",
  room: "M4 11l8-7 8 7M6 9.5V20h12V9.5M10 20v-5.5h4V20",
  hedgehog:
    "M3 16.5c0-6 3.6-10 8.6-10 4.6 0 7.4 3.3 7.9 7.4l1.5 1.4c.4.4.1 1.2-.5 1.2H5M6.5 9L5 6.7M10 7l-.7-2.8M14 7.2l.8-2.7M8 13l-1.6-1.4M12 11.6l-1-1.9M16.2 13.4v.1M7 16.5V19M15 16.5V19",
  heart: "M12 20S3.5 15 3.5 9A4.6 4.6 0 0 1 12 6.6 4.6 4.6 0 0 1 20.5 9C20.5 15 12 20 12 20z",
  notes: "M6 3.5h9l4 4V20.5H6zM15 3.5v4h4M9.5 12h6M9.5 16h6",
  voices: "M5 10v4M9 6.5v11M13 9v6M17 5v14M21 10v4",
  settings:
    "M4 7h9M18 7h2M4 17h2M11 17h9M15.5 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM8.5 14.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z",
  help: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM9.6 9.6c.2-1.4 1.2-2.2 2.5-2.2 1.4 0 2.5.9 2.5 2.2 0 1.8-2.6 2-2.6 3.9M12 16.6v.1",
} as const;

/** Names a drawing. A rare one is its line itself, kept beside the one part of the app that shows it, in `drawings.ts`. */
export type IconName = keyof typeof DRAWINGS | `M${string}`;

/**
 * Draws an icon as high as a line of the text beside it. It says nothing by itself: the words or the button around it do.
 *
 * @example
 * <Icon name="shelf" />
 */
export function Icon({ name }: { readonly name: IconName }): ReactNode {
  const line = name in DRAWINGS ? DRAWINGS[name as keyof typeof DRAWINGS] : name;
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={line} />
    </svg>
  );
}
