// A quiet link: words that lead somewhere, beside the buttons that do something. Its styles are in text-link.css.
import type { ComponentProps, ReactNode } from "react";
import { Icon } from "./icon.tsx";

interface TextLinkProps extends Omit<ComponentProps<"a">, "className" | "style" | "href"> {
  /** Where it leads. A screen of the app has no address of this kind: `openScreen` opens it. */
  readonly href: string;
}

/**
 * A link that stands by itself, as tall as a finger needs. Not for a word in the middle of a sentence.
 *
 * @example
 * <TextLink href={privacyPath(language)}>{say("privacy.link")}</TextLink>
 */
export function TextLink({ children, ...own }: TextLinkProps): ReactNode {
  return (
    <a {...own} className="text-link">
      {children}
      <Icon name="onward" />
    </a>
  );
}
