// The reminder for its section in Settings: what the reader has chosen, and what the phone allows.
import type { ReminderChoice } from "@app/core/companion";
import type { Failure, ModuleContext } from "@app/core/contracts";
import type { ReminderLeave, Reminders } from "@app/platform/reminder";
import { storagePort } from "@app/platform/storage";
import { useEffect, useEffectEvent, useState } from "react";
import { keepChoice, readChoice } from "./reminder-choice.ts";

/** What the section shows and changes. */
export interface ReminderInUse {
  /** Whether a reminder comes: the reader wants it, and the phone allows it. */
  readonly isOn: boolean;
  readonly minute: number;
  /** The reader has just said yes, and the phone does not allow it. */
  readonly isBlocked: boolean;
  readonly failure: Failure | undefined;
  readonly turn: (isOn: boolean) => void;
  readonly moveTo: (minute: number) => void;
}

interface Known {
  readonly choice: ReminderChoice;
  readonly leave: ReminderLeave;
}

/** Returns `undefined` until both have answered. */
export function useReminder(context: ModuleContext, remind: Reminders): ReminderInUse | undefined {
  const [known, setKnown] = useState<Known>();
  const [hasAsked, setHasAsked] = useState(false);
  const [failure, setFailure] = useState<Failure>();
  const look = useEffectEvent(async (): Promise<void> => {
    const [choice, leave] = await Promise.all([
      readChoice(context.bodyOf(storagePort)),
      remind.leave(),
    ]);
    setKnown({ choice, leave });
  });
  useEffect(() => {
    // Whoever comes back may have been in the settings of the phone.
    const lookInSight = (): void => {
      if (document.visibilityState === "visible") void look();
    };
    lookInSight();
    document.addEventListener("visibilitychange", lookInSight);
    return () => {
      document.removeEventListener("visibilitychange", lookInSight);
    };
  }, []);
  if (known === undefined) return undefined;

  const { choice, leave } = known;
  const choose = async (next: ReminderChoice): Promise<void> => {
    setFailure(undefined); // so that the same note, when it comes again, is read out again
    setKnown({ choice: next, leave });
    setFailure(await keepChoice(context, next));
  };
  const turn = async (isOn: boolean): Promise<void> => {
    await choose({ ...choice, isOn });
    setHasAsked(isOn);
    if (isOn) setKnown({ choice: { ...choice, isOn }, leave: await remind.ask() });
  };
  return {
    isOn: choice.isOn && leave === "given",
    minute: choice.minute,
    isBlocked: hasAsked && leave === "refused",
    failure,
    turn: (isOn) => void turn(isOn),
    moveTo: (minute) => void choose({ ...choice, minute }),
  };
}
