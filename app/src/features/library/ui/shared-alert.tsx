// The question before a file of another app or of a website comes onto the shelf.
import { type ReactNode, useEffect } from "react";
import { Alert } from "../../../shell/layers/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { useSharedQuestion } from "../shared-question.ts";
import { libraryWords } from "../words.ts";

/** How many files are named, and how much of each name: whoever sends them has chosen it. */
const MOST_NAMES = 3;
const MOST_LETTERS = 60;

/** Names the files. Whatever closes it without "Add" is a no. */
export function SharedAlert(): ReactNode {
  const say = useWords(libraryWords);
  const question = useSharedQuestion();
  useEffect(
    () => () => {
      question?.answer(false);
    },
    [question],
  );
  // After a reload the address still names this alert. If the files are still there, they come in a moment.
  if (question === undefined) {
    return (
      <Alert title={say("shared.nothing")}>
        <p>{say("shared.nothingText")}</p>
      </Alert>
    );
  }
  const { files, answer } = question;
  const names = files.slice(0, MOST_NAMES).map(({ name }) => name.slice(0, MOST_LETTERS));
  const more = files.length - names.length;
  return (
    <Alert
      title={say("shared.question")}
      action={{
        label: say("shared.add"),
        onClick: () => {
          answer(true);
        },
      }}
    >
      <p>{[...names, ...(more > 0 ? [`+${String(more)}`] : [])].join(", ")}</p>
      <p>{say("shared.text")}</p>
    </Alert>
  );
}
