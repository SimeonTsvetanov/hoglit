// The book that is on its way, with its own cover. It stands on the middle of its lower edge.
import type { Picture } from "@app/core/contracts";
import { type ReactNode, useState } from "react";
import type { BookOnItsWay } from "../../../shell/import/index.ts";
import { thingOf } from "./pictures.ts";
import { useShowPicture } from "./show-picture.ts";
import { titleLines } from "./title-lines.ts";

/** The front of the book, left of the pages that can be seen. */
const FRONT = { x: -46, y: -124, width: 84, height: 124 } as const;
const LINE_HEIGHT = 17;

interface BookPropProps {
  /** Missing until the file has said what it is: then the cover is still blank. */
  readonly book: BookOnItsWay | undefined;
}

/** Draws the book. */
export function BookProp({ book }: BookPropProps): ReactNode {
  /** The cover that the browser could not draw. */
  const [broken, setBroken] = useState<Picture>();
  const cover = book?.cover;
  return (
    <>
      <use href={thingOf("pages")} />
      <rect {...FRONT} rx="5" className="bringing-cover" />
      {cover === undefined || cover === broken ? (
        <Title title={book?.title ?? ""} />
      ) : (
        <Cover
          cover={cover}
          onBroken={() => {
            setBroken(cover);
          }}
        />
      )}
      <use href={thingOf("spine")} />
    </>
  );
}

function Title({ title }: { readonly title: string }): ReactNode {
  return titleLines(title).map((line, at) => (
    <text
      key={`${String(at)} ${line}`}
      x="-31"
      y={-98 + at * LINE_HEIGHT}
      className="bringing-title"
    >
      {line}
    </text>
  ));
}

interface CoverProps {
  readonly cover: Picture;
  readonly onBroken: () => void;
}

/** As on the shelf: a cover with another shape is shown whole, and what it leaves free is filled with itself. */
function Cover({ cover, onBroken }: CoverProps): ReactNode {
  const fill = useShowPicture(cover);
  const whole = useShowPicture(cover);
  return (
    <>
      <image ref={fill} {...FRONT} preserveAspectRatio="xMidYMid slice" opacity=".55" />
      <image ref={whole} {...FRONT} preserveAspectRatio="xMidYMid meet" onError={onBroken} />
    </>
  );
}
