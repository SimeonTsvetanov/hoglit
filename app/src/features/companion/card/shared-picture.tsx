// A picture that a reader can share, with its two ways out of the app. They see all that is on it before anything leaves.
import type { Failure } from "@app/core/contracts";
import { filesPort } from "@app/platform/files";
import { type ReactNode, useEffect, useState } from "react";
import { FailureNote, type PartProps } from "../../../shell/layers/index.ts";
import { Button } from "../../../shell/look/index.ts";
import { fillText, useWords } from "../../../shell/words/index.ts";
import { cardWords } from "./card-words.ts";
import "./shared-picture.css";

interface SharedPictureProps extends PartProps {
  /** Of the file. */
  readonly name: string;
  /** Draws it, once: another picture needs another `key`. */
  readonly draw: () => Promise<Blob>;
  /** What is on it, for whoever cannot see it. */
  readonly alt: string;
  /** What stands there until it is drawn. */
  readonly wait: string;
  /** What others will see on it, and what not. */
  readonly note: string;
}

/** Shows it. The words of the card (`cardWords`) have to be there. */
export function SharedPicture(props: SharedPictureProps): ReactNode {
  const { context, name, draw, alt, wait, note } = props;
  const say = useWords(cardWords);
  const picture = usePicture(draw);
  const [failure, setFailure] = useState<Failure>();
  const [saved, setSaved] = useState(false);
  const files = context.bodyOf(filesPort);
  const { sharePicture } = files;
  const save = async ({ content }: Picture): Promise<void> => {
    const answer = await files.save({ name, content });
    setFailure(answer.ok ? undefined : answer.error);
    setSaved(answer.ok && answer.value);
  };
  return (
    <div className="card">
      <div className="card-place">
        {picture ? (
          <img className="card-picture" src={picture.address} alt={alt} />
        ) : (
          <p role="status">{wait}</p>
        )}
      </div>
      <p className="card-note">{note}</p>
      {failure && <FailureNote failure={failure} />}
      {sharePicture && (
        <Button
          kind="main"
          onClick={() => {
            if (picture) void sharePicture({ name, content: picture.content });
          }}
        >
          {say("share")}
        </Button>
      )}
      <Button
        kind={sharePicture ? "plain" : "main"}
        onClick={() => {
          if (picture) void save(picture);
        }}
      >
        {say("save")}
      </Button>
      <p className="card-note" role="status">
        {saved && fillText(say("saved"), { file: name })}
      </p>
    </div>
  );
}

interface Picture {
  readonly content: Blob;
  readonly address: string;
}

/** Draws it once. `undefined` until it is there. */
function usePicture(draw: () => Promise<Blob>): Picture | undefined {
  const [first] = useState(() => draw);
  const [picture, setPicture] = useState<Picture>();
  const [cause, setCause] = useState<unknown>();
  useEffect(() => {
    let address: string | undefined;
    let isOver = false;
    first().then((content) => {
      if (isOver) return;
      address = URL.createObjectURL(content);
      setPicture({ content, address });
    }, setCause);
    return () => {
      isOver = true;
      if (address !== undefined) URL.revokeObjectURL(address);
    };
  }, [first]);
  if (cause !== undefined) throw new Error("The picture could not be drawn.", { cause });
  return picture;
}
