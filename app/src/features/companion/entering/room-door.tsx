// The way into the room, wherever it is opened from. What is drawn at once is the door: the room itself is large, and nobody should look
// at a word that says so.
import type { ComponentType, ReactNode } from "react";
import { createElement, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { ageOf, growthOf, levelOf } from "@app/core/companion";
import { type PartProps, Screen } from "../../../shell/layers/index.ts";
import { isStill } from "../../../shell/look/index.ts";
import { startMovement } from "../../../shell/motion/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import type { FigureProps } from "../bringing/figure.tsx";
import { useCompanion } from "../use-companion.ts";
import { whenDrawn } from "../wings/when-drawn.ts";
import { companionWords } from "../words.ts";
import type { ShipScreenProps } from "../ship/ui/ship-screen.tsx";
import { Deck } from "./deck.tsx";
import { leapHome } from "./leap-home.ts";
import { type Entering, playEntering } from "./play-entering.ts";

/** Shows the room of the hedgehog, and until it is there how the hedgehog goes to it. With less motion it is just there. */
export function RoomDoor({ context }: PartProps): ReactNode {
  const say = useWords(companionWords);
  const room = useRoomScreen();
  const view = useCompanion(context);
  const [isShown, setIsShown] = useState(false);
  const [hasBegun, setHasBegun] = useState(false);
  const [door, setDoor] = useState<"shut" | "open" | "none">(() => (isStill() ? "none" : "shut"));
  const page = useRef<HTMLDivElement>(null);
  // While the page is still there: whoever leaves the room sees the hedgehog go back to its boat.
  useLayoutEffect(() => {
    const element = page.current;
    return () => {
      if (element !== null) leapHome(element);
    };
  }, []);
  return (
    <div ref={page} className="entering-page" data-door={door}>
      {room && (hasBegun || door !== "shut") ? (
        // Not as JSX: the rules cannot know that a component found while drawing is the same one each time.
        createElement(room, {
          context,
          onShown: () => {
            setIsShown(true);
          },
        })
      ) : (
        <div className="entering-wait">
          <Screen title={say("room.title")} isTitleSeen={false}>
            {null}
          </Screen>
        </div>
      )}
      {door === "shut" && view.state === "read" && (
        <Way
          age={ageOf(levelOf(growthOf(view.records.sessions, view.records.earlierGrowth)))}
          chosen={view.outfit}
          isThere={isShown}
          onBegun={() => {
            setHasBegun(true);
          }}
          onIn={() => {
            setDoor("open");
          }}
        />
      )}
    </div>
  );
}

interface WayProps extends FigureProps {
  /** Whether the room is there and can be seen through the door. */
  readonly isThere: boolean;
  /** The deck is seen and everything on it moves by itself. To draw the room takes long, and would hold up that first picture. */
  readonly onBegun: () => void;
  readonly onIn: () => void;
}

/** The hedgehog on its way from the boat to its rug. */
function Way({ isThere, onBegun, onIn, ...figure }: WayProps): ReactNode {
  const layer = useRef<HTMLDivElement>(null);
  const entering = useRef<Entering>(undefined);
  const arrive = useEffectEvent(onIn);
  const tellBegun = useEffectEvent(onBegun);
  const begin = useEffectEvent((drawing: HTMLElement): Entering => {
    drawing.toggleAttribute("data-drawn", true);
    const scene = playEntering(drawing, onIn);
    if (isThere) scene.open();
    return scene;
  });
  // Before anything is painted: its place in the boat has to be empty in the same moment. Until the deck and the hedgehog are drawn
  // the shelf stays in sight, and when they do not come, the room is there without them.
  useLayoutEffect(() => {
    const { current: drawing } = layer;
    if (drawing === null) return undefined;
    const over = new AbortController();
    whenDrawn(drawing, over.signal, (isDrawn) => {
      if (!isDrawn) {
        arrive();
        return;
      }
      const scene = begin(drawing);
      entering.current = scene;
      // The second of the next pictures comes when the first of them is on the screen.
      let pictures = 0;
      const stop = startMovement(() => {
        pictures += 1;
        if (pictures < 2) return "moving";
        tellBegun();
        return "still";
      });
      over.signal.addEventListener("abort", stop);
      over.signal.addEventListener("abort", scene.end);
    });
    return () => {
      over.abort();
    };
  }, []);
  useEffect(() => {
    if (isThere) entering.current?.open();
  }, [isThere]);
  return <Deck ref={layer} {...figure} />;
}

type RoomScreen = ComponentType<ShipScreenProps>;

/** Kept once it is there, so that the room is entered at once the next time. */
let loaded: RoomScreen | undefined;

/**
 * Loads the room with all of its pictures.
 *
 * @throws What went wrong, while drawing. The shell then says that this part cannot be shown, and offers to try again.
 */
function useRoomScreen(): RoomScreen | undefined {
  const [state, setState] = useState<{ readonly room?: RoomScreen; readonly cause?: unknown }>(
    () => (loaded === undefined ? {} : { room: loaded }),
  );
  const isThere = state.room !== undefined;
  useEffect(() => {
    if (isThere) return;
    import("../room/room-entry.ts")
      .then((file) => file.loadRoom())
      .then(
        (room) => {
          loaded = room;
          setState({ room });
        },
        (cause: unknown) => {
          setState({ cause });
        },
      );
  }, [isThere]);
  if ("cause" in state) throw state.cause;
  return state.room;
}
