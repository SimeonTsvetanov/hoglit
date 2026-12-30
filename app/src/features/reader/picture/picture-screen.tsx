// A picture of the book over the whole window, to be looked at closely. The X closes it, and so does a tap beside it.
import { type ReactNode, useId, useRef } from "react";
import { Alert, CloseButton, Monocle, useBookId, useFrame } from "../../../shell/layers/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { readerWords } from "../words.ts";
import { type LookedAt, pictureLookedAt } from "./looked-at.ts";
import { usePicture } from "./use-picture.ts";
import "./picture-screen.css";

/** Shows the picture whose glass was tapped last. After a new start none is known, and an alert says how to get it back. */
export function PictureScreen(): ReactNode {
  const bookId = useBookId();
  const lookedAt = pictureLookedAt();
  if (lookedAt === undefined || lookedAt.bookId !== bookId) return <PictureGone />;
  return <PictureFrame lookedAt={lookedAt} />;
}

function PictureGone(): ReactNode {
  const say = useWords(readerWords);
  return (
    <Alert title={say("picture.title")}>
      <p>{say("picture.gone")}</p>
    </Alert>
  );
}

function PictureFrame({ lookedAt }: { readonly lookedAt: LookedAt }): ReactNode {
  const say = useWords(readerWords);
  const { first, close } = useFrame<HTMLHeadingElement>(true);
  const titleId = useId();
  const box = useRef<HTMLDivElement>(null);
  const state = usePicture(box, lookedAt, close);
  if (state === "failed") return <PictureGone />;
  return (
    <div className="reader-picture" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <h1 id={titleId} className="reader-picture-title" ref={first} tabIndex={-1}>
        {say("picture.title")}
      </h1>
      <Monocle isReady={state === "there"}>
        <div className="reader-picture-box" ref={box} />
      </Monocle>
      <div className="reader-picture-close">
        <CloseButton onClick={close} />
      </div>
    </div>
  );
}
