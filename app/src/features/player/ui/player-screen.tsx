// The listening screen: what plays, how far it is, and the buttons. What plays is kept in now-listening.ts, because the sheets
// over this screen speak of it too.
import type { Failure, ModuleContext } from "@app/core/contracts";
import { type ReactNode, useEffect, useEffectEvent, useId, useRef, useState } from "react";
import {
  CloseButton,
  FailureNote,
  layersWords,
  type PartProps,
  Screen,
  SlotParts,
  useBookId,
  useFrame,
  useHasBar,
} from "../../../shell/layers/index.ts";
import { Button } from "../../../shell/look/index.ts";
import { dropCover } from "../../../shell/motion/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import type { Listening } from "../listening.ts";
import {
  leaveListening,
  startListening,
  useListeningView,
  useOpenRecording,
} from "../now-listening.ts";
import { useCoverOnItsWay } from "../use-cover-on-its-way.ts";
import { playerWords } from "../words.ts";
import { Controls } from "./controls.tsx";
import { CoverPicture } from "./cover-picture.tsx";
import { MoreButtons } from "./more-buttons.tsx";
import { PlaceLine } from "./place-line.tsx";
import "./player-screen.css";

/** Opens the recording that the screen was opened with, at the place where the listener was. */
export function PlayerScreen({ context }: PartProps): ReactNode {
  const bookId = useBookId();
  const [attempt, setAttempt] = useState(0);
  if (bookId === undefined) {
    throw new Error('The player has no book: call openScreen("full.player", { bookId }).');
  }
  return (
    <OneListening
      key={attempt}
      context={context}
      bookId={bookId}
      onTryAgain={() => {
        setAttempt(attempt + 1);
      }}
    />
  );
}

interface OneListeningProps {
  readonly context: ModuleContext;
  readonly bookId: string;
  readonly onTryAgain: () => void;
}

/** Shows one attempt to open the recording: the player, or why it did not open. */
function OneListening({ context, bookId, onTryAgain }: OneListeningProps): ReactNode {
  const [failure, setFailure] = useState<Failure>();
  const open = useOpenRecording();
  const leave = useEffectEvent(leaveListening.bind(undefined, useHasBar()));
  useEffect(() => {
    let isLeft = false;
    void startListening(context, bookId).then((started) => {
      if (!isLeft && !started.ok) setFailure(started.error);
    });
    return () => {
      isLeft = true;
      leave();
    };
  }, [context, bookId]);
  if (failure !== undefined) return <NotOpened failure={failure} onTryAgain={onTryAgain} />;
  return <PlayerFrame listening={open?.opened.edition.id === bookId ? open : undefined} />;
}

/** The frame of the player. Its heading is the title of the book, and the X stands above it as on every screen. */
function PlayerFrame({ listening }: { readonly listening: Listening | undefined }): ReactNode {
  const say = useWords(playerWords);
  const titleId = useId();
  const { first, close } = useFrame<HTMLHeadingElement>(true);
  const cover = useRef<HTMLDivElement>(null);
  useCoverOnItsWay(listening, cover);
  const book = listening?.opened.book;
  const authors = book?.authors.join(", ") ?? "";
  return (
    <section className="player" aria-labelledby={titleId} aria-busy={listening === undefined}>
      <div className="player-content">
        <CoverPicture ref={cover} cover={listening?.opened.cover} />
        <div className="player-side">
          <div className="player-names" lang={book?.language}>
            <h1 id={titleId} className="player-title" tabIndex={-1} ref={first}>
              {book?.title ?? say("title")}
            </h1>
            {authors !== "" && <p className="player-authors">{authors}</p>}
          </div>
          {/* It stands at the upper right. Here, because Tab goes on from the heading. */}
          <div className="player-corner">
            <SlotParts slot="player.button" />
            <CloseButton onClick={close} />
          </div>
          {listening && <Playing listening={listening} />}
        </div>
      </div>
    </section>
  );
}

function Playing({ listening }: { readonly listening: Listening }): ReactNode {
  const { failure } = useListeningView(listening);
  return (
    <>
      <PlaceLine listening={listening} />
      <Controls listening={listening} />
      {failure && <FailureNote failure={failure} />}
      <MoreButtons listening={listening} />
    </>
  );
}

interface NotOpenedProps {
  readonly failure: Failure;
  readonly onTryAgain: () => void;
}

function NotOpened({ failure, onTryAgain }: NotOpenedProps): ReactNode {
  const say = useWords(playerWords);
  const sayInShell = useWords(layersWords);
  useEffect(dropCover, []);
  return (
    <Screen title={say("notOpened")}>
      <FailureNote failure={failure}>
        <Button onClick={onTryAgain}>{sayInShell("tryAgain")}</Button>
      </FailureNote>
    </Screen>
  );
}
