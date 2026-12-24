// The books that the shelf puts into the room: the covers on the board of the year, and the spines in the bookcase.
import type { ReactNode } from "react";
import { BOARDS, BOOKS_PER_BOARD, coversOf, type Spine } from "../../bookcase.ts";
import { ROOM_COLOURS } from "../../room-colours.ts";
import { Picture } from "./picture.tsx";

const COVERS_PER_ROW = 7;

/** Draws one small cover for every book that was finished this year. */
export function YearCovers({ finished }: { readonly finished: number }): ReactNode {
  return coversOf(finished).map((colour, index) => {
    const x = 150 + (index % COVERS_PER_ROW) * 11.4;
    const y = 57 + Math.floor(index / COVERS_PER_ROW) * 16.5;
    return (
      <g key={x + y * 400} transform={`translate(${String(x)} ${String(y)})`}>
        <rect x=".8" y="1" width="9.4" height="14" rx="1" fill={ROOM_COLOURS.shadow} />
        <rect width="9.4" height="14" rx="1" fill={colour} />
        <path d="M1.2 0v14" stroke={ROOM_COLOURS.light} strokeWidth=".9" opacity=".45" />
        <circle cx="5.6" cy="5.4" r="2.1" fill={ROOM_COLOURS.paper} opacity=".75" />
      </g>
    );
  });
}

/** Fills the bookcase. Boards that are still empty hold a few small things. */
export function Spines({ spines }: { readonly spines: readonly Spine[] }): ReactNode {
  const boardsInUse = Math.ceil(spines.length / BOOKS_PER_BOARD);
  return (
    <>
      {boardsInUse < BOARDS - 2 && <Picture of="globe" />}
      {boardsInUse < BOARDS - 1 && <Picture of="teapot" />}
      {boardsInUse < BOARDS && <Picture of="basket" />}
      {spines.map((spine) => (
        <SpineOnBoard key={spine.id} spine={spine} />
      ))}
    </>
  );
}

function SpineOnBoard({ spine }: { readonly spine: Spine }): ReactNode {
  const { x, y, height, colour, mark, isFinished } = spine;
  const { light, ink, paper, gold, goldLight } = ROOM_COLOURS;
  const across = (from: number): string => `M0 ${String(from)}h8.8`;
  return (
    <g transform={`translate(${String(x)} ${y.toFixed(1)})`}>
      <rect width="8.8" height={height} rx="1.2" fill={colour} />
      <path d={`M1.3 1v${String(height - 2)}`} stroke={light} strokeWidth="1.1" opacity=".35" />
      <path d={`M8.2 0v${String(height)}`} stroke={ink} strokeWidth="1.2" opacity=".22" />
      {mark === 1 && <path d={across(height - 5)} stroke={paper} strokeWidth="1.1" opacity=".7" />}
      {mark === 2 && (
        <path
          d={across(height - 4) + across(height - 7)}
          stroke={ink}
          strokeWidth=".9"
          opacity=".45"
        />
      )}
      {mark === 3 && (
        <rect x="2.4" y="12" width="4" height="6" rx=".8" fill={paper} opacity=".75" />
      )}
      {isFinished && (
        <>
          <path d="M0 4.6h8.8v4H0Z" fill={gold} />
          <path d={across(5.4)} stroke={goldLight} strokeWidth=".9" />
        </>
      )}
    </g>
  );
}
