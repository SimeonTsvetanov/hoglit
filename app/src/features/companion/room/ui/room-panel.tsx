// The words that belong to what is near, on a panel over the lower part of the room.
import { type ReactNode, type RefCallback, useEffect, useRef } from "react";
import { Button, IconButton } from "../../../../shell/look/index.ts";
import { useWords } from "../../../../shell/words/index.ts";
import { roomWords } from "../../later-words.ts";
import type { NearWords } from "./describe-kit.ts";
import "./room-panel.css";

interface RoomPanelProps {
  readonly words: NearWords;
  readonly panel: RefCallback<HTMLElement>;
  /** What stands before the title. */
  readonly picture?: ReactNode;
  /** What stands between the words and the buttons. */
  readonly children?: ReactNode;
  readonly onBack: () => void;
}

/** Says what the near thing says, and leads on. Its heading gets the focus, so that a screen reader begins with it. */
export function RoomPanel({ words, picture, children, panel, onBack }: RoomPanelProps): ReactNode {
  const say = useWords(roomWords);
  const { title, lines, lead, also } = words;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true }); // the panel still slides in
  }, [title]);
  return (
    <div ref={panel} className="room-panel">
      <div className="room-panel-head">
        {picture}
        <h2 ref={heading} tabIndex={-1}>
          {title}
        </h2>
        <IconButton icon="close" label={say("room.back")} onClick={onBack} />
      </div>
      {lines.map((line) => (
        <p key={line.id}>{line.text}</p>
      ))}
      {children}
      {lead && (
        <Button kind="main" onClick={lead.go}>
          {lead.label}
        </Button>
      )}
      {also && <Button onClick={also.go}>{also.label}</Button>}
    </div>
  );
}
