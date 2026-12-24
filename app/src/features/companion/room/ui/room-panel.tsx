// The words that belong to what is near, on a panel over the lower part of the room.
import { type ReactNode, type RefCallback, useEffect, useRef } from "react";
import { Button, IconButton } from "../../../../shell/look/index.ts";
import { useWords } from "../../../../shell/words/index.ts";
import { companionWords } from "../../words.ts";
import type { NearWords } from "./describe.tsx";
import "./room-panel.css";

interface RoomPanelProps {
  readonly words: NearWords;
  readonly panel: RefCallback<HTMLElement>;
  readonly onBack: () => void;
}

/** Says what the near thing says, and leads on. Its heading gets the focus, so that a screen reader begins with it. */
export function RoomPanel({ words, panel, onBack }: RoomPanelProps): ReactNode {
  const say = useWords(companionWords);
  const { title, lines, lead } = words;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true }); // the panel still slides in
  }, [title]);
  return (
    <div ref={panel} className="room-panel">
      <div className="room-panel-head">
        <h2 ref={heading} tabIndex={-1}>
          {title}
        </h2>
        <IconButton icon="close" label={say("room.back")} onClick={onBack} />
      </div>
      {lines.map((line) => (
        <p key={line.id}>{line.text}</p>
      ))}
      {lead && (
        <Button kind="main" onClick={lead.go}>
          {lead.label}
        </Button>
      )}
    </div>
  );
}
