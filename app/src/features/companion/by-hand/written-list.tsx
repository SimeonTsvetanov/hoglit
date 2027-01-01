// What the reader has added, each with an X: a slip of the finger may not stay for ever.
import type { Failure, ModuleContext, Session, Stored } from "@app/core/contracts";
import { knowsHour } from "@app/core/sessions";
import { type ReactNode, useState } from "react";
import { FailureNote } from "../../../shell/layers/index.ts";
import { Button, Entries, Entry, IconButton } from "../../../shell/look/index.ts";
import { removeByHand } from "../../../shell/recorder/index.ts";
import {
  fillText,
  useLanguage,
  useWords,
  writeClock,
  writeMinutes,
} from "../../../shell/words/index.ts";
import { byHandWords } from "./by-hand-words.ts";
import { useDayName } from "./write-when.ts";
import { listWritten } from "./written-days.ts";

/** So many are seen at first. */
const SEEN = 3;

interface WrittenListProps {
  readonly context: ModuleContext;
  readonly records: { readonly sessions: readonly Stored<Session>[]; readonly today: string };
}

/** Returns the minute of the day at which a session began, by the clock of that day. */
const minuteOf = ({ startedAt, utcOffsetMinutes }: Session): number =>
  (Math.floor(startedAt / 60_000) + utcOffsetMinutes) % (24 * 60);

/** Draws the list, and nothing while it is empty. */
export function WrittenList({ context, records }: WrittenListProps): ReactNode {
  const say = useWords(byHandWords);
  const [language] = useLanguage();
  const [failure, setFailure] = useState<Failure>();
  const [isWhole, setIsWhole] = useState(false);
  const nameDay = useDayName(records.today);
  const written = listWritten(records.sessions);
  const seen = isWhole ? written : written.slice(0, SEEN);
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
        {seen.map((session) => {
          const { id, mode, day, activeSeconds } = session;
          const time = writeMinutes(activeSeconds / 60, language);
          const how = say(mode === "listen" ? "how.listen" : "how.read");
          const values = { how, when: nameDay(day), hour: writeClock(minuteOf(session), language) };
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
                <strong>{time}</strong>{" "}
                <span>{fillText(say(knowsHour(session) ? "entry.hour" : "entry"), values)}</span>
              </Entry>
            </li>
          );
        })}
      </Entries>
      {seen.length < written.length && (
        <Button
          onClick={() => {
            setIsWhole(true);
          }}
        >
          {fillText(say("all"), { count: String(written.length) })}
        </Button>
      )}
    </section>
  );
}
