// The section of the reminder in Settings: whether the phone reminds the reader, and at which hour. Only where a device can.
import { type Reminders, reminderPort } from "@app/platform/reminder";
import { type ReactNode, useState } from "react";
import { FailureNote, type PartProps } from "../../../shell/layers/index.ts";
import { Button, Section, Segments, Slider } from "../../../shell/look/index.ts";
import {
  fillText,
  useLanguage,
  useLaterWords,
  useWords,
  writeClock,
} from "../../../shell/words/index.ts";
import { useReminder } from "../use-reminder.ts";
import { messageWords } from "../messages/message-words.ts";
import "./reminder-section.css";

/** The hours to choose from, in minutes of the day: nobody is woken, and after midnight another day has begun. */
const HOURS = { first: 6 * 60, last: 23 * 60 + 30, step: 30 } as const;

/** Shows the section on a phone that can remind, and nothing elsewhere. */
export function ReminderSection({ context }: PartProps): ReactNode {
  const { remind } = context.bodyOf(reminderPort);
  return remind && <SectionWithWords context={context} remind={remind} />;
}

interface OnSuchPhone extends PartProps {
  readonly remind: Reminders;
}

/** Waits for the words, which no other device loads. */
function SectionWithWords(props: OnSuchPhone): ReactNode {
  return useLaterWords(messageWords) === "there" ? <ReminderChoices {...props} /> : null;
}

function ReminderChoices({ context, remind }: OnSuchPhone): ReactNode {
  const say = useWords(messageWords);
  const inUse = useReminder(context, remind);
  if (inUse === undefined) return null;
  const { isOn, minute, isBlocked, failure, turn, moveTo } = inUse;
  return (
    <Section title={say("title")}>
      <Segments
        label={say("title")}
        choices={[true, false].map((answer) => ({
          value: answer,
          text: say(answer ? "on" : "off"),
        }))}
        chosen={isOn}
        onChoose={turn}
      />
      {isOn && <HourLine minute={minute} onMove={moveTo} />}
      {isBlocked && (
        <>
          <p role="status">{say("blocked")}</p>
          <Button onClick={() => void remind.openSettings()}>{say("open")}</Button>
        </>
      )}
      <p>{say("meaning")}</p>
      {failure && <FailureNote failure={failure} />}
    </Section>
  );
}

interface HourLineProps {
  readonly minute: number;
  readonly onMove: (minute: number) => void;
}

/** The hour in words, and a line to move it. It is kept when the handle is let go. */
function HourLine({ minute, onMove }: HourLineProps): ReactNode {
  const say = useWords(messageWords);
  const [language] = useLanguage();
  const [held, setHeld] = useState<number>();
  const text = fillText(say("time"), { time: writeClock(held ?? minute, language) });
  return (
    <>
      <p className="reminder-hour">{text}</p>
      <Slider
        label={say("time.label")}
        valueText={text}
        max={HOURS.last - HOURS.first} // the line begins at 0, and the hours with the first one
        step={HOURS.step}
        value={(held ?? minute) - HOURS.first}
        onHold={(at) => {
          setHeld(at === undefined ? undefined : at + HOURS.first);
        }}
        onMove={(at) => {
          onMove(at + HOURS.first);
        }}
      />
    </>
  );
}
