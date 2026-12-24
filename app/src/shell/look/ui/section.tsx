// A part of a screen with a heading of its own, such as a section of Settings. Its styles are in section.css.
import { type ReactNode, useId } from "react";

interface SectionProps {
  /** The heading. A screen reader names the section by it. */
  readonly title: string;
  readonly children: ReactNode;
}

/**
 * Puts what belongs together under a heading, one thing below the other. Every section of Settings is one, so all look alike.
 *
 * @example
 * <Section title={say("language.title")}>…</Section>
 */
export function Section({ title, children }: SectionProps): ReactNode {
  const titleId = useId();
  return (
    <section className="section" aria-labelledby={titleId}>
      <h2 className="section-title" id={titleId}>
        {title}
      </h2>
      {children}
    </section>
  );
}
