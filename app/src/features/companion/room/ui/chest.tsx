// Things that are nowhere in the room, in a row that a finger moves.
import type { ReactNode } from "react";
import type { ThingCode } from "../../thing-codes.ts";
import { useThingName } from "../../thing-names.ts";
import { ThingIcon } from "../../ui/thing.tsx";
import "./chest.css";

interface ChestProps {
  readonly name: string;
  readonly things: readonly ThingCode[];
  /** The one that is in the hand. */
  readonly hand?: ThingCode | undefined;
  readonly onTake: (code: ThingCode) => void;
}

/** Draws the row. Nothing while there are none. */
export function Chest({ name, things, hand, onTake }: ChestProps): ReactNode {
  const sayThing = useThingName();
  if (things.length === 0) return null;
  return (
    <ul className="room-chest" aria-label={name}>
      {things.map((code) => (
        <li key={code}>
          <button
            type="button"
            aria-label={sayThing(code)}
            aria-pressed={code === hand}
            onClick={() => {
              onTake(code);
            }}
          >
            <ThingIcon of={code} />
          </button>
        </li>
      ))}
    </ul>
  );
}
