// The part of the section Privacy with which a reader deletes the reading history.
import { type ReactNode, useEffect } from "react";
import { FailureNote, openScreen } from "../../../shell/layers/index.ts";
import { Button } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { forgetOutcome, useDeletion } from "../deletion.ts";
import { helpWords } from "../words.ts";

/** The button that asks first (delete-history-alert.tsx), and below it how the deletion went. */
export function HistoryDeletion(): ReactNode {
  const say = useWords(helpWords);
  const deletion = useDeletion();
  useEffect(() => forgetOutcome, []);
  return (
    <div className="help-deletion">
      <Button
        onClick={() => {
          openScreen("alert.delete-history");
        }}
      >
        {say("deletion.open")}
      </Button>
      {/* Always there, because a screen reader says only what changes in a place that it knows already. */}
      <p className="help-outcome" role="status">
        {deletion.step === "running" && say("deletion.running")}
        {deletion.step === "done" && say("deletion.done")}
      </p>
      {deletion.step === "failed" && <FailureNote failure={deletion.failure} />}
    </div>
  );
}
