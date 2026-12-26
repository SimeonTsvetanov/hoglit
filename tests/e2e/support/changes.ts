// What an attribute has been over time: for a movement that would be over before a test could look at it on a busy machine.
import type { Page } from "@playwright/test";

/** Every value that the attribute gets from now on, anywhere on the page. */
export async function followAttribute(
  page: Page,
  name: string,
): Promise<() => Promise<readonly string[]>> {
  const seen = await page.evaluateHandle((attribute) => {
    const values: string[] = [];
    new MutationObserver((changes) => {
      for (const { target } of changes) {
        const value = target instanceof Element ? target.getAttribute(attribute) : null;
        if (value !== null && value !== values.at(-1)) values.push(value);
      }
    }).observe(document, { subtree: true, attributeFilter: [attribute] });
    return values;
  }, name);
  return () => seen.jsonValue();
}
