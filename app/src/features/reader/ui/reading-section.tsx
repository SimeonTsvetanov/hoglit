// The section "Reading" of Settings: what holds for every book in a wide window.
import type { ReactNode } from "react";
import { FailureNote, type PartProps } from "../../../shell/layers/index.ts";
import { Section } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { useTextSettings } from "../use-text-settings.ts";
import { readerWords } from "../words.ts";
import { WideRows } from "./wide-rows.tsx";

/** Shows the section on every device: a phone can be a foldable, and a window of a computer can be narrow just now. */
export function ReadingSection({ context }: PartProps): ReactNode {
  const say = useWords(readerWords);
  const inUse = useTextSettings(context, undefined);
  return (
    <Section title={say("title")}>
      <p>{say("wide.note")}</p>
      {inUse && <WideRows context={context} settings={inUse.settings} choose={inUse.choose} />}
      {inUse?.failure && <FailureNote failure={inUse.failure} />}
    </Section>
  );
}
