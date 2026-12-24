// The upper edge of the room: the hedgehog's name with how it is, which lead to all that was read, and the way out.
import type { ReactNode, Ref } from "react";
import { layersWords, openScreen } from "../../../../shell/layers/index.ts";
import { IconButton } from "../../../../shell/look/index.ts";
import { useWords } from "../../../../shell/words/index.ts";
import { fillText } from "../../fill-text.ts";
import type { HealthNow } from "../../health-now.ts";
import { HealthBar, useHealthWords } from "../../ui/vital-signs.tsx";
import { companionWords } from "../../words.ts";

interface RoomHeadProps {
  readonly name: string;
  readonly level: number;
  readonly health: HealthNow;
  /** While something is near, its words have an X of their own. */
  readonly isHidden: boolean;
  readonly refs: { readonly name: Ref<HTMLDivElement>; readonly first: Ref<HTMLHeadingElement> };
  readonly onLeave: () => void;
}

/** Draws both. The room keeps clear of the name, however much stands there. */
export function RoomHead(props: RoomHeadProps): ReactNode {
  const { name, level, health, isHidden, refs, onLeave } = props;
  const say = useWords(companionWords);
  const sayInShell = useWords(layersWords);
  const feels = useHealthWords(health);
  const values = { name, level: String(level), health: String(health.health) };
  return (
    <>
      <div ref={refs.name} className="room-name" data-hidden={isHidden} inert={isHidden}>
        <h1 id="room-name" ref={refs.first} tabIndex={-1}>
          {name}
        </h1>
        <p>{fillText(say("growth.level"), values)}</p>
        <HealthBar health={health.health} />
        <button
          type="button"
          aria-label={[fillText(say("hero.label"), values), feels].join(" ")}
          onClick={() => {
            openScreen("companion.home");
          }}
        />
      </div>
      {!isHidden && (
        <div className="room-leave">
          <IconButton icon="close" label={sayInShell("close")} onClick={onLeave} />
        </div>
      )}
    </>
  );
}
