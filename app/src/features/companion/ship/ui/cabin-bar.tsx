// The bar below a cabin: the way to its neighbours, to the whole ship, and to the chest.
import type { CabinCode } from "@app/core/companion";
import type { ReactNode, RefCallback } from "react";
import { Icon, IconButton } from "../../../../shell/look/index.ts";
import { fillText, useWords } from "../../../../shell/words/index.ts";
import { shipWords } from "../../words.ts";
import { useCabinName } from "../thing-from-sea.ts";
import type { Travel, Where } from "./use-travel.ts";

/** A chest with its lid. */
const CHEST = "M4 11V8a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v3M4 11h16v8.5H4zM10.5 11v3.5h3V11";
/** A boat with its sail. */
const SHIP = "M3.5 16h17l-2.3 4.5H5.8zM11.5 16V3.5c4 2 6.5 5.5 7 10h-7M9 13.5H5c.3-3.3 1.6-6 4-8z";

/** The open cabins and where the reader is among them. */
export interface Neighbours {
  readonly at: Where;
  readonly cabins: readonly CabinCode[];
  readonly go: Travel["go"];
}

/** Returns the cabin beside this one, or `undefined` at the end of the row. */
export function neighbourOf({ at, cabins }: Neighbours, side: 1 | -1): CabinCode | undefined {
  return at === "ship" ? undefined : cabins[cabins.indexOf(at) + side];
}

interface StepProps {
  readonly neighbours: Neighbours;
  readonly side: 1 | -1;
}

/** An arrow to the next cabin. At the end of the row its place stays empty, so that nothing moves below the finger. */
function Step({ neighbours, side }: StepProps): ReactNode {
  const say = useWords(shipWords);
  const sayCabin = useCabinName();
  const to = neighbourOf(neighbours, side);
  if (to === undefined) return <span className="ship-bar-end" />;
  return (
    <IconButton
      icon={side === 1 ? "onward" : "back"}
      label={fillText(say(side === 1 ? "bar.next" : "bar.back"), { cabin: sayCabin(to) })}
      onClick={() => {
        neighbours.go(to);
      }}
    />
  );
}

/** The two arrows with the name of the cabin between them. While something is in the hand it goes along. */
export function CabinSteps({ neighbours }: { readonly neighbours: Neighbours }): ReactNode {
  const sayCabin = useCabinName();
  const { at, cabins } = neighbours;
  if (cabins.length < 2 || at === "ship") return null;
  return (
    <div className="ship-steps">
      <Step neighbours={neighbours} side={-1} />
      <strong>{sayCabin(at)}</strong>
      <Step neighbours={neighbours} side={1} />
    </div>
  );
}

interface CabinBarProps {
  readonly neighbours: Neighbours;
  /** While something is near, its words stand there. */
  readonly isHidden: boolean;
  readonly bar: RefCallback<HTMLElement>;
  /** Missing while there is nothing to put anywhere. */
  readonly onArrange: (() => void) | undefined;
  /** What stands above the bar. */
  readonly children: ReactNode;
}

/** Draws the bar. */
export function CabinBar(props: CabinBarProps): ReactNode {
  const { neighbours, isHidden, bar, onArrange, children } = props;
  const say = useWords(shipWords);
  const sayCabin = useCabinName();
  const { at, cabins, go } = neighbours;
  const isAlone = cabins.length < 2;
  const name = at === "ship" || isAlone ? say("ship.whole") : sayCabin(at);
  return (
    <nav
      ref={bar}
      className="ship-bar"
      aria-label={say("bar.label")}
      data-hidden={isHidden}
      inert={isHidden}
    >
      {children}
      {!isAlone && <Step neighbours={neighbours} side={-1} />}
      <button
        type="button"
        className="ship-bar-name"
        // What is written there comes first, for whoever says it to the phone.
        aria-label={[name, say("ship.see")].join(". ")}
        onClick={() => {
          go("ship");
        }}
      >
        <Icon name={SHIP} />
        <span>{name}</span>
      </button>
      {onArrange && <IconButton icon={CHEST} label={say("bar.arrange")} onClick={onArrange} />}
      {!isAlone && <Step neighbours={neighbours} side={1} />}
    </nav>
  );
}
