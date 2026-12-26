// Shows closed books on their way back to the shelf, with one kind of scene. Nothing is drawn until then.
import {
  type ReactNode,
  type Ref,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { type Landing, playLandingsWith } from "../../../shell/motion/index.ts";

/** A closed book, of whichever kind. */
type Closed = Omit<Landing, "onEnd">;

interface CloserProps<Mine extends Closed> {
  /** Tells whether this is the scene for it. */
  readonly isFor: (closed: Closed) => closed is Mine;
  /** Plays it in the element that `children` has drawn. Returns the function that ends it. */
  readonly play: (layer: HTMLElement, closed: Mine, onEnd: () => void) => () => void;
  /** Draws the scene. */
  readonly children: (ref: Ref<HTMLDivElement>) => ReactNode;
}

/** Shows each book for which it is, for as long as this is there. */
export function Closer<Mine extends Closed>({
  children,
  play,
  ...own
}: CloserProps<Mine>): ReactNode {
  const [shown, setShown] = useState<{ readonly closed: Mine; readonly onEnd: () => void }>();
  const isFor = useEffectEvent((closed: Closed) => (own.isFor(closed) ? closed : undefined));
  useEffect(
    () =>
      playLandingsWith(({ onEnd: tellEnd, ...closed }) => {
        const mine = isFor(closed);
        if (mine === undefined) return undefined;
        const end = (): void => {
          setShown(undefined);
          tellEnd();
        };
        setShown({ closed: mine, onEnd: end });
        return { end };
      }),
    [],
  );
  if (shown === undefined) return null;
  return createPortal(
    <Closing shown={shown} play={play}>
      {children}
    </Closing>,
    document.body,
  );
}

interface ClosingProps<Mine extends Closed> extends Pick<CloserProps<Mine>, "play" | "children"> {
  readonly shown: { readonly closed: Mine; readonly onEnd: () => void };
}

function Closing<Mine extends Closed>({ shown, children, ...own }: ClosingProps<Mine>): ReactNode {
  const layer = useRef<HTMLDivElement>(null);
  const play = useEffectEvent(() =>
    layer.current === null ? undefined : own.play(layer.current, shown.closed, shown.onEnd),
  );
  // Before anything is painted: the page has to seem to stay where it was. It is played once for each book.
  useLayoutEffect(() => play(), [shown]);
  return children(layer);
}
