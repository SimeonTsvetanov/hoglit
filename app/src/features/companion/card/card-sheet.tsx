// The sheet with the picture that a reader can share: it shows all that is on it before anything leaves the app.
import { ageOf, growthOf, levelOf, stageOf } from "@app/core/companion";
import type { Failure } from "@app/core/contracts";
import { filesPort } from "@app/platform/files";
import { type ReactNode, useEffect, useState } from "react";
import { daylightAt, readMoment } from "../../../shell/daylight/index.ts";
import { FailureNote, type PartProps, Sheet } from "../../../shell/layers/index.ts";
import { Button } from "../../../shell/look/index.ts";
import { fillText, useLaterWords, useWords } from "../../../shell/words/index.ts";
import { useStageName } from "../ship/stage-name.ts";
import { useCompanion } from "../use-companion.ts";
import { useShipWords } from "../use-later-texts.ts";
import { companionWords } from "../words.ts";
import { cardWords } from "./card-words.ts";
import { type Card, drawCard } from "./draw-card.ts";
import "./card-sheet.css";

/** Where one finds the app. */
const ADDRESS = "app.hoglit.com";
/** From here on the picture is one of the night. */
const DARK = 0.5;

/** Opens the picture once its texts are there and the level is known. */
export function CardSheet({ context }: PartProps): ReactNode {
  const words = useLaterWords(cardWords);
  if (words === "missing") throw new Error("The texts of the picture did not load.");
  const hasShip = useShipWords();
  const view = useCompanion(context);
  if (words !== "there" || !hasShip || view.state === "reading") return null;
  return <Opened context={context} view={view} />;
}

type View = Exclude<ReturnType<typeof useCompanion>, { state: "reading" }>;

function Opened({ context, view }: PartProps & { readonly view: View }): ReactNode {
  const say = useWords(cardWords);
  const sayCompanion = useWords(companionWords);
  const sayStage = useStageName();
  if (view.state === "unreadable") {
    return (
      <Sheet title={sayCompanion("screen.title")}>
        <FailureNote failure={view.failure} />
      </Sheet>
    );
  }
  const name = view.name ?? sayCompanion("screen.title");
  const level = levelOf(growthOf(view.records.sessions, view.records.earlierGrowth));
  const levelText = { level: String(level), ship: sayStage(stageOf(level)) };
  const card: Card = {
    age: ageOf(level),
    mood: "proud",
    chosen: view.outfit,
    level,
    isNight: daylightAt(readMoment()).darkness > DARK,
    texts: {
      name,
      level: fillText(say("on.level"), levelText),
      motto: say("on.motto"),
      address: ADDRESS,
    },
  };
  return (
    <Sheet title={fillText(say("title"), { name })} isTall>
      <Drawn key={JSON.stringify(card)} context={context} card={card} />
    </Sheet>
  );
}

/** The picture with its two ways out of the app. */
function Drawn({ context, card }: PartProps & { readonly card: Card }): ReactNode {
  const say = useWords(cardWords);
  const picture = usePicture(card);
  const [failure, setFailure] = useState<Failure>();
  const [saved, setSaved] = useState(false);
  const files = context.bodyOf(filesPort);
  const { sharePicture } = files;
  const name = `hoglit-${String(card.level)}.jpg`;
  const named = { name: card.texts.name, level: String(card.level) };
  const save = async ({ content }: Picture): Promise<void> => {
    const answer = await files.save({ name, content });
    setFailure(answer.ok ? undefined : answer.error);
    setSaved(answer.ok && answer.value);
  };
  return (
    <div className="card">
      <div className="card-place">
        {picture ? (
          <img
            className="card-picture"
            src={picture.address}
            alt={fillText(say("picture"), named)}
          />
        ) : (
          <p role="status">{fillText(say("wait"), named)}</p>
        )}
      </div>
      <p className="card-note">{say("note")}</p>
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

/** Draws the card once. `undefined` until it is there. The part has a key, so a card never changes under it. */
function usePicture(card: Card): Picture | undefined {
  const [first] = useState(card);
  const [picture, setPicture] = useState<Picture>();
  const [cause, setCause] = useState<unknown>();
  useEffect(() => {
    let address: string | undefined;
    let isOver = false;
    drawCard(first).then((content) => {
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
