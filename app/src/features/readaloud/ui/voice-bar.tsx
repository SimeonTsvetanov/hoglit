// The buttons of the voice, below the page.
import type { ReactNode } from "react";
import { FailureNote, openScreen, useBookId } from "../../../shell/layers/index.ts";
import { Button, Icon, type IconName } from "../../../shell/look/index.ts";
import { useWords } from "../../../shell/words/index.ts";
import type { Aloud } from "../aloud.ts";
import { endAloud, useAloud, useAloudView } from "../now-aloud.ts";
import { readaloudWords } from "../words.ts";
import { AddVoice } from "./add-voice.tsx";
import "./voice-bar.css";

/** The part for the slot `reader.voice`. Until the device has named its voices the buttons are there and do nothing. */
export function VoiceBar(): ReactNode {
  const say = useWords(readaloudWords);
  const bookId = useBookId();
  const aloud = useAloud();
  return (
    <div className="voice-bar" role="group" aria-label={say("bar")}>
      {aloud === undefined ? <PlayButton isSpeaking /> : <Buttons aloud={aloud} />}
      <VoiceButton
        icon="close"
        label={say("end")}
        onClick={() => {
          if (bookId !== undefined) endAloud(bookId);
        }}
      />
    </div>
  );
}

function Buttons({ aloud }: { readonly aloud: Aloud }): ReactNode {
  const say = useWords(readaloudWords);
  const { isSpeaking, isWaiting, language = "", failure } = useAloudView(aloud);
  return (
    <>
      {failure && (
        <div className="voice-failure">
          <FailureNote failure={failure}>
            {failure.code === "NO_VOICE" && aloud.voices.moreFor(language) && (
              <Button
                kind="main"
                onClick={() => {
                  openScreen("sheet.voice");
                }}
              >
                {say("own.offer")}
              </Button>
            )}
            {failure.code === "NO_VOICE" && !aloud.voices.moreFor(language) && (
              <AddVoice aloud={aloud} kind="main" />
            )}
          </FailureNote>
        </div>
      )}
      <VoiceButton
        icon="settings"
        label={say("settings")}
        onClick={() => {
          openScreen("sheet.voice");
        }}
      />
      <VoiceButton
        icon="back"
        label={say("previous")}
        onClick={() => {
          aloud.goBy(-1);
        }}
      />
      <PlayButton
        isSpeaking={isSpeaking}
        isWaiting={isWaiting}
        onClick={() => {
          aloud.toggle();
        }}
      />
      <VoiceButton
        icon="onward"
        label={say("next")}
        onClick={() => {
          aloud.goBy(1);
        }}
      />
    </>
  );
}

interface PlayButtonProps {
  readonly isSpeaking: boolean;
  readonly isWaiting?: boolean;
  readonly onClick?: () => void;
}

function PlayButton({ isSpeaking, isWaiting = false, onClick }: PlayButtonProps): ReactNode {
  const say = useWords(readaloudWords);
  return (
    <VoiceButton
      icon={isSpeaking ? "pause" : "play"}
      label={say(isSpeaking ? "pause" : "play")}
      isMain
      isWaiting={isWaiting}
      onClick={onClick}
    />
  );
}

interface VoiceButtonProps {
  readonly icon: IconName;
  readonly label: string;
  /** The one that is pressed most stands out. */
  readonly isMain?: boolean;
  /** Breathes until something can be heard. */
  readonly isWaiting?: boolean;
  readonly onClick: (() => void) | undefined;
}

function VoiceButton({
  icon,
  label,
  isMain = false,
  isWaiting = false,
  onClick,
}: VoiceButtonProps): ReactNode {
  return (
    <button
      type="button"
      className="voice-button"
      data-is-main={isMain}
      aria-busy={isWaiting ? true : undefined}
      aria-label={label}
      title={label}
      aria-disabled={onClick === undefined}
      onClick={onClick}
    >
      <Icon name={icon} />
    </button>
  );
}
