// The question before the reading history is deleted.
import type { ReactNode } from "react";
import { Alert, type PartProps } from "../../../shell/layers/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { startDeletion } from "../deletion.ts";
import { helpWords } from "../words.ts";
import "./delete-history-alert.css";

/** Says what goes and what stays, and deletes only when the reader then says so. Settings tells how it went. */
export function DeleteHistoryAlert({ context }: PartProps): ReactNode {
  const say = useWords(helpWords);
  return (
    <Alert
      title={say("deletion.question")}
      action={{
        label: say("deletion.delete"),
        kind: "danger",
        onClick: () => void startDeletion(context),
      }}
      more={
        <details className="help-stays">
          <summary>{say("deletion.whatStays")}</summary>
          <p>{say("deletion.stays")}</p>
        </details>
      }
    >
      <p>{say("deletion.goes")}</p>
    </Alert>
  );
}
