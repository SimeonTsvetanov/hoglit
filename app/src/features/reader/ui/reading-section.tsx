// The section "Reading" of Settings: the way to the look of the pages, and what holds for every book: the volume keys of a phone, and
// what stands where in a wide window.
import { keysPort } from "@app/platform/keys";
import type { ReactNode } from "react";
import { FailureNote, openScreen, type PartProps } from "../../../shell/layers/index.ts";
import { Button, Section } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import { USUAL } from "../text-steps.ts";
import { useTextSettings } from "../use-text-settings.ts";
import { readerWords } from "../words.ts";
import { WideRows } from "./wide-rows.tsx";
import { YesNoRow } from "./yes-no-row.tsx";

/** Shows the section on every device: a phone can be a foldable, and a window of a computer can be narrow just now. */
export function ReadingSection({ context }: PartProps): ReactNode {
  const say = useWords(readerWords);
  const inUse = useTextSettings(context, undefined);
  const hasVolumeKeys = context.bodyOf(keysPort).volume !== undefined;
  return (
    <Section title={say("title")}>
      <Button
        onClick={() => {
          openScreen("sheet.text-of-new-books");
        }}
      >
        {say("section.pages")}
      </Button>
      {hasVolumeKeys && inUse && (
        <>
          <YesNoRow
            name="volume.turn"
            answers={["volume.on", "volume.off"]}
            isOn={inUse.settings.turnsWithVolume ?? USUAL.turnsWithVolume}
            onChoose={(turnsWithVolume) => {
              inUse.choose({ turnsWithVolume });
            }}
          />
          <p>{say("volume.note")}</p>
        </>
      )}
      <p>{say("wide.note")}</p>
      {inUse && <WideRows context={context} settings={inUse.settings} choose={inUse.choose} />}
      {inUse?.failure && <FailureNote failure={inUse.failure} />}
    </Section>
  );
}
