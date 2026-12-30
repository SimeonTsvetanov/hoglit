// The upper edge of the room: the hedgehog's name with how it is, which lead to all that was read, and the way out.
import type { ReactNode, Ref } from "react";
import { CloseButton, openScreen } from "../../../../shell/layers/index.ts";
import { IconButton } from "../../../../shell/look/index.ts";
import { fillText, useWords } from "../../../../shell/words/index.ts";
import type { Today } from "../../today.ts";
import { DayBar, useAmount, useMoodWords } from "../../ui/day-bar.tsx";
import { companionWords } from "../../words.ts";

interface RoomHeadProps {
  readonly name: string;
  readonly level: number;
  readonly today: Today;
  /** While something is near, its words have an X of their own. */
  readonly isHidden: boolean;
  readonly refs: { readonly name: Ref<HTMLDivElement>; readonly first: Ref<HTMLHeadingElement> };
  readonly onLeave: () => void;
}

/** Draws both. The room keeps clear of the name, however much stands there. */
export function RoomHead(props: RoomHeadProps): ReactNode {
  const { name, level, today, isHidden, refs, onLeave } = props;
  const say = useWords(companionWords);
  const feels = useMoodWords(today);
  const values = { name, level: String(level), amount: useAmount(today) };
  return (
    <>
      <div ref={refs.name} className="room-name" data-hidden={isHidden} inert={isHidden}>
        <h1 id="room-name" ref={refs.first} tabIndex={-1}>
          {name}
        </h1>
        <p>{fillText(say("growth.level"), values)}</p>
        <DayBar today={today} />
        <button
          type="button"
          aria-label={[fillText(say("hero.label"), values), feels].join(" ")}
          onClick={() => {
            openScreen("companion.home");
          }}
        />
        <span className="room-add">
          <IconButton
            icon="add"
            label={say("time.add")}
            onClick={() => {
              openScreen("sheet.by-hand");
            }}
          />
        </span>
      </div>
      {!isHidden && (
        <div className="room-leave">
          <CloseButton onClick={onLeave} />
        </div>
      )}
    </>
  );
}
