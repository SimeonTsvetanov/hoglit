// The question before the reading history is deleted.
import type { ReactNode } from "react";
import { Alert, type PartProps } from "../../../shell/layers/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { startDeletion } from "../deletion.ts";
import { helpWords } from "../words.ts";

/** Says what goes and what stays, and deletes only when the reader then says so. Settings tells how it went. */
export function DeleteHistoryAlert({ context }: PartProps): ReactNode {
  const say = useWords(helpWords);
  return (
    <Alert
      title={say("deletion.question")}
      action={{ label: say("deletion.delete"), onClick: () => void startDeletion(context) }}
    >
      <p>{say("deletion.goes")}</p>
      <p>{say("deletion.stays")}</p>
    </Alert>
  );
}
