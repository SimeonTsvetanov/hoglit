// What the reader has added for today and yesterday, each with an X: a slip of the finger may not stay for ever.
import type { Failure, ModuleContext, Session, Stored } from "@app/core/contracts";
import { type ReactNode, useState } from "react";
import { FailureNote } from "../../../shell/layers/index.ts";
import { Entries, Entry, IconButton } from "../../../shell/look/index.ts";
import { removeByHand } from "../../../shell/recorder/index.ts";
import { fillText, useLanguage, useWords, writeMinutes } from "../../../shell/words/index.ts";
import { byHandWords } from "./by-hand-words.ts";
import { writtenLately } from "./written-days.ts";

interface WrittenListProps {
  readonly context: ModuleContext;
  readonly records: { readonly sessions: readonly Stored<Session>[]; readonly today: string };
}

/** Draws the list, and nothing while it is empty. */
export function WrittenList({ context, records }: WrittenListProps): ReactNode {
  const say = useWords(byHandWords);
  const [language] = useLanguage();
  const [failure, setFailure] = useState<Failure>();
  const written = writtenLately(records.sessions, records.today);
  if (written.length === 0) return null;
  const remove = async (id: string): Promise<void> => {
    const removed = await removeByHand(context.contextOf("shell.recorder"), id);
    setFailure(removed.ok ? undefined : removed.error);
  };
  return (
    <section className="by-hand-list">
      <h2>{say("list")}</h2>
      {failure && <FailureNote failure={failure} />}
      <Entries>
        {written.map(({ id, mode, day, activeSeconds }) => {
          const time = writeMinutes(activeSeconds / 60, language);
          const how = say(mode === "listen" ? "how.listen" : "how.read");
          const when = say(day === records.today ? "when.today" : "when.yesterday");
          return (
            <li key={id}>
              <Entry
                aside={
                  <IconButton
                    icon="close"
                    label={fillText(say("remove"), { time })}
                    onClick={() => void remove(id)}
                  />
                }
              >
                <strong>{time}</strong> <span>{fillText(say("entry"), { how, when })}</span>
              </Entry>
            </li>
          );
        })}
      </Entries>
    </section>
  );
}
