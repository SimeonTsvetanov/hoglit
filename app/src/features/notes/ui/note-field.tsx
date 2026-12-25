// The field for the text of a note. It keeps by itself what is written, so there is no "Save" to forget.
import { type ReactNode, useEffect, useId, useRef, useState } from "react";

/** So long after the last letter the text is kept. */
const PAUSE_MS = 400;

interface NoteFieldProps {
  readonly label: string;
  /** What stands in it while it is empty. */
  readonly hint: string;
  /** The text as it is kept when the field opens. */
  readonly text: string;
  /** Hears the text after a pause, when the field is left, and when it closes. */
  readonly onWritten: (text: string) => Promise<void>;
}

/** Draws the field. It grows with its text where the browser can do that. */
export function NoteField({ label, hint, text, onWritten }: NoteFieldProps): ReactNode {
  const id = useId();
  const [written, setWritten] = useState(text);
  const waiting = useRef<{ readonly timer: number; readonly text: string } | undefined>(undefined);
  const tell = useRef(onWritten);
  useEffect(() => {
    tell.current = onWritten;
  });
  const keep = (): void => {
    if (waiting.current === undefined) return;
    window.clearTimeout(waiting.current.timer);
    const { text: latest } = waiting.current;
    waiting.current = undefined;
    void tell.current(latest);
  };
  useEffect(() => {
    // A phone may end an app that is out of sight without a word.
    window.addEventListener("pagehide", keep);
    document.addEventListener("visibilitychange", keep);
    return () => {
      window.removeEventListener("pagehide", keep);
      document.removeEventListener("visibilitychange", keep);
      keep();
    };
  }, []);
  return (
    <div className="notes-field">
      <label htmlFor={id}>{label}</label>
      <textarea
        id={id}
        rows={3}
        value={written}
        placeholder={hint}
        onBlur={keep}
        onChange={({ target }) => {
          setWritten(target.value);
          window.clearTimeout(waiting.current?.timer);
          waiting.current = { text: target.value, timer: window.setTimeout(keep, PAUSE_MS) };
        }}
      />
    </div>
  );
}
