// Finds the parts of an XML file by the way that leads to them.
import { attributeOf, type MarkupElement } from "@app/engines/books";

/** Returns the elements that stand directly in this one. */
export function childrenOf({ content }: MarkupElement, name?: string): readonly MarkupElement[] {
  return content.filter(
    (node): node is MarkupElement =>
      typeof node !== "string" && (name === undefined || node.name === name),
  );
}

/** Follows a way of names from an element inwards, always to the first one of the name. */
export function childAt(
  element: MarkupElement,
  ...way: readonly string[]
): MarkupElement | undefined {
  let found: MarkupElement | undefined = element;
  for (const name of way) found = found && childrenOf(found, name)[0];
  return found;
}

/** Returns an attribute of the element at the end of such a way. Most settings of Word stand in one called "val". */
export function valueAt(
  element: MarkupElement,
  way: readonly string[],
  attribute = "val",
): string | undefined {
  const found = childAt(element, ...way);
  return found && attributeOf(found, attribute);
}
