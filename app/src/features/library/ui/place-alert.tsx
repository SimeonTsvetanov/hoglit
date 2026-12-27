// The question where books are kept, before the first one is added on a phone that can keep them in a folder.
import { filesPort } from "@app/platform/files";
import type { ReactNode } from "react";
import { Alert, closeScreen, type PartProps } from "../../../shell/layers/index.ts";
import { Button } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { chooseFolder, pickInside, settlePlace } from "../book-place.ts";
import { libraryWords } from "../words.ts";

/** Offers the folder first. Whatever closes it without an answer leaves the question open for the next book. */
export function PlaceAlert({ context }: PartProps): ReactNode {
  const say = useWords(libraryWords);
  const inside = (): void => {
    void pickInside(context.bodyOf(filesPort)); // first of all, or no window opens
    void settlePlace(context);
    closeScreen("alert.book-place");
  };
  return (
    <Alert
      title={say("place.question")}
      action={{
        label: say("place.folder"),
        kind: "main",
        onClick: () => void chooseFolder(context, say("place.copying")),
      }}
      more={<Button onClick={inside}>{say("place.inside")}</Button>}
    >
      <p>{say("place.text")}</p>
    </Alert>
  );
}
